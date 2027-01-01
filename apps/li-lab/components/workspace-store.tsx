"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { WorkspaceUser } from "@/lib/auth";
import { loadMethods, writeMethod } from "@/lib/cloud-methods";
import { defaultSettings, demoMethods } from "@/lib/demo-data";
import { mergeBundledMethods } from "@/lib/method-library";
import type { MethodArticle, UpdateSettings } from "@/lib/types";

type Workspace = {
  user: WorkspaceUser | null;
  loadError: boolean;
  methods: MethodArticle[];
  hydrated: boolean;
  saveMethod: (article: MethodArticle) => Promise<boolean>;
  archiveMethod: (id: string) => Promise<boolean>;
  restoreMethod: (id: string) => Promise<boolean>;
  deleteMethod: (id: string) => Promise<boolean>;
  settings: UpdateSettings;
  saveSettings: (settings: UpdateSettings) => Promise<UpdateSettings>;
  cloudMode: boolean;
  canPreviewWorkspace: boolean;
};

const WorkspaceContext = createContext<Workspace | null>(null);

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [methods, setMethods] = useState<MethodArticle[]>(demoMethods);
  const [settings, setSettings] = useState<UpdateSettings>(defaultSettings);
  const [hydrated, setHydrated] = useState(false);
  const cloudMode = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const [user, setUser] = useState<WorkspaceUser | null>(null);
  const [loadError, setLoadError] = useState(false);
  const current = useRef(methods);
  const pending = useRef(Promise.resolve());

  useEffect(() => {
    let stopped = false;
    let last: WorkspaceUser | null | undefined;
    let checking = false;

    async function check() {
      if (checking || stopped) return;
      checking = true;
      try {
        let next: WorkspaceUser | null = null;
        let saved = demoMethods;
        if (cloudMode) {
          const response = await fetch("/api/me", { cache: "no-store" });
          if (!response.ok) throw new Error();
          next = await response.json() as WorkspaceUser | null;
          if (stopped) return;
          if (last !== undefined) {
            // The OTP form has an authenticated intermediate step for profile/password setup.
            if (last === null && window.location.pathname === "/login") return;
            if (last?.id !== next?.id || last?.role !== next?.role || last?.canManageAccess !== next?.canManageAccess) {
              window.location.reload();
            }
            return;
          }
          setUser(next);
          if (next?.role === "admin") {
            void fetch("/api/admin/preferences", { cache: "no-store" }).then(async response => {
              if (!response.ok) throw new Error();
              const settings = await response.json();
              if (!stopped) setSettings(settings);
            }).catch(() => undefined);
          }
          saved = mergeBundledMethods(await loadMethods(next?.id));
        } else if (process.env.NODE_ENV === "development") {
          next = { id: "demo-owner", role: "admin", canManageAccess: false };
          const local = localStorage.getItem("li-lab-methods");
          if (local) saved = mergeBundledMethods(JSON.parse(local));
          const settings = localStorage.getItem("li-lab-settings");
          if (settings) setSettings(JSON.parse(settings));
        }
        if (stopped) return;
        last = next;
        setUser(next);
        current.current = saved;
        setMethods(saved);
        setHydrated(true);
        setLoadError(false);
      } catch {
        if (!stopped && last === undefined) setLoadError(true);
      } finally { checking = false; }
    }
    void check();
    if (!cloudMode) return () => { stopped = true; };
    const timer = window.setInterval(() => { if (last && !document.hidden) void check(); }, 30000);
    window.addEventListener("focus", check);
    window.addEventListener("pageshow", check);
    return () => {
      stopped = true;
      window.clearInterval(timer);
      window.removeEventListener("focus", check);
      window.removeEventListener("pageshow", check);
    };
  }, [cloudMode]);

  const commit = useCallback((item: MethodArticle | string, action?: "archived" | "draft" | "delete") => {
    const operation = pending.current.then(async () => {
      if (!user || !hydrated) return false;
      const id = typeof item === "string" ? item : item.id;
      const previous = current.current.find(a => a.id === id);
      const source = typeof item === "string" ? previous : item;
      if (previous?.status === "published" || (previous?.status === "archived" && !action)) return false;
      if (!source || (source.status === "published" && user.role !== "admin")) return false;
      const article = { ...source, version: previous ? previous.version + 1 : source.version,
        updatedAt: new Date().toISOString() };
      if (action && action !== "delete") article.status = action;
      const rest = current.current.filter(a => a.id !== id);
      const updated = action === "delete" ? rest : [article, ...rest];
      if (cloudMode) await writeMethod(user.id, article, previous, action === "delete");
      else localStorage.setItem("li-lab-methods", JSON.stringify(updated));
      current.current = updated;
      setMethods(updated);
      return true;
    }).catch(() => false);
    pending.current = operation.then(() => undefined);
    return operation;
  }, [cloudMode, user, hydrated]);

  const value = useMemo<Workspace>(
    () => ({
      user, loadError, methods, hydrated,
      saveMethod: commit,
      archiveMethod: id => commit(id, "archived"),
      restoreMethod: id => commit(id, "draft"),
      deleteMethod: id => commit(id, "delete"),
      settings,
      saveSettings: async (next) => {
        let saved: UpdateSettings = { ...next, version: next.version + 1, updatedAt: new Date().toISOString() };
        if (cloudMode) {
          const response = await fetch("/api/admin/preferences", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(next) });
          const payload = await response.json() as UpdateSettings | { error?: string };
          if (!response.ok) throw new Error("error" in payload ? payload.error : "Settings could not be saved");
          saved = payload as UpdateSettings;
        }
        setSettings(saved);
        if (!cloudMode) window.localStorage.setItem("li-lab-settings", JSON.stringify(saved));
        return saved;
      },
      cloudMode,
      canPreviewWorkspace: user?.role === "admin"
    }),
    [user, loadError, cloudMode, hydrated, methods, settings, commit]
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace() {
  const context = useContext(WorkspaceContext);
  if (!context) throw new Error("useWorkspace must be used inside WorkspaceProvider");
  return context;
}

export function ModePill() {
  const { cloudMode } = useWorkspace();
  return <span className="mode-pill">{cloudMode ? "CLOUD WORKSPACE" : "LOCAL DEMO MODE"}</span>;
}
