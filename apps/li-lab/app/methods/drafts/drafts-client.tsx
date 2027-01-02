"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useWorkspace } from "@/components/workspace-store";
import { methodArticleSchema } from "@/lib/validation";
import type { MethodArticle } from "@/lib/types";

const Markdown = dynamic(() => import("@/components/markdown").then(module => module.Markdown), {
  loading: () => <p className="meta" role="status">Loading preview…</p>
});

// Selection is entirely local. Keep deep links without re-requesting the route.
function replaceDraftUrl(id?: string) {
  if (window.location.pathname !== "/methods/drafts") return;
  const query = id ? `?draft=${encodeURIComponent(id)}` : "";
  window.history.replaceState(null, "", "/methods/drafts" + query);
}

const starter = `# Untitled method note

Begin with the question this note should help you answer.

## What I learned

- Separate direct evidence from interpretation.
- Keep uncertainty visible.

## What I want to test next

Write the next useful question here.`;

type Collection = "active" | "trash";
type EditorMode = "edit" | "preview";

function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || `note-${Date.now()}`;
}

function makeDraft(): MethodArticle {
  const id = crypto.randomUUID();
  return {
    id,
    slug: `untitled-${id}`,
    title: "Untitled method note",
    excerpt: "A concise description of what this note helps explain.",
    content: starter,
    tags: ["DNA", "CATALYSIS"],
    status: "draft",
    author: "Li Lab member",
    updatedAt: new Date().toISOString(),
    version: 1
  };
}

function formatUpdated(value: string) {
  const date = new Date(value);
  const elapsed = Date.now() - date.getTime();
  if (elapsed >= 0 && elapsed < 60_000) return "Updated just now";
  if (elapsed >= 0 && elapsed < 3_600_000) return `Updated ${Math.max(1, Math.floor(elapsed / 60_000))}m ago`;
  if (elapsed >= 0 && elapsed < 86_400_000) return `Updated ${Math.max(1, Math.floor(elapsed / 3_600_000))}h ago`;
  return `Updated ${date.toLocaleDateString("en-SG", { day: "2-digit", month: "short" })}`;
}

function DraftWorkspace() {
  const router = useRouter();
  const params = useSearchParams();
  const { user, cloudMode, loadError, methods, hydrated, saveMethod, archiveMethod, restoreMethod, deleteMethod } = useWorkspace();
  const [collection, setCollection] = useState<Collection>("active");
  const [editorMode, setEditorMode] = useState<EditorMode>("edit");
  const [selectedId, setSelectedId] = useState("");
  const [query, setQuery] = useState("");
  const [title, setTitle] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [content, setContent] = useState("");
  const [tags, setTags] = useState("");
  const [dirty, setDirty] = useState(false);
  const [saveMessage, setSaveMessage] = useState("Saved");
  const canPublish = user?.role === "admin";
  const [failure, setFailure] = useState("");
  const editNumber = useRef(0);
  const initialized = useRef(false);
  const createdFromQuery = useRef(false);

  const activeDrafts = useMemo(() => methods.filter((item) => item.status === "draft").sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt)), [methods]);
  const trashDrafts = useMemo(() => methods.filter((item) => item.status === "archived").sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt)), [methods]);
  const selected = methods.find((item) => item.id === selectedId && (item.status === "draft" || item.status === "archived"));
  const visibleDrafts = (collection === "active" ? activeDrafts : trashDrafts).filter((item) => `${item.title} ${item.excerpt} ${item.tags.join(" ")}`.toLowerCase().includes(query.trim().toLowerCase()));

  const selectDraft = useCallback((id: string) => {
    setSelectedId(id);
    setEditorMode("edit");
    replaceDraftUrl(id);
  }, []);

  const createDraft = useCallback(async () => {
    const draft = makeDraft();
    if (!await saveMethod(draft)) return setFailure("Could not create a draft. Please retry.");
    setCollection("active");
    selectDraft(draft.id);
  }, [saveMethod, selectDraft]);

  useEffect(() => {
    if (!hydrated || initialized.current) return;
    initialized.current = true;
    queueMicrotask(() => {
      const requestedId = params.get("draft");
      const requested = methods.find((item) => item.id === requestedId && (item.status === "draft" || item.status === "archived"));
      if (params.get("new") === "1" && !createdFromQuery.current) {
        createdFromQuery.current = true;
        createDraft();
        return;
      }
      if (requested) {
        setCollection(requested.status === "archived" ? "trash" : "active");
        setSelectedId(requested.id);
      } else if (activeDrafts[0]) {
        selectDraft(activeDrafts[0].id);
      } else if (trashDrafts[0]) {
        setCollection("trash");
        selectDraft(trashDrafts[0].id);
      }
    });
  }, [activeDrafts, createDraft, hydrated, methods, params, selectDraft, trashDrafts]);

  const opened = useRef("");
  useEffect(() => {
    if (!selected || selected.id === opened.current) return;
    opened.current = selected.id;
    editNumber.current++;
    queueMicrotask(() => {
      setTitle(selected.title);
      setExcerpt(selected.excerpt);
      setContent(selected.content);
      setTags(selected.tags.join(", "));
      setDirty(false);
      setSaveMessage(selected.status === "archived" ? `Archived ${new Date(selected.updatedAt).toLocaleDateString("en-SG", { day: "2-digit", month: "short" })}` : `Saved at ${new Date(selected.updatedAt).toLocaleTimeString("en-SG", { hour: "2-digit", minute: "2-digit" })}`);
    });
  }, [selected]);

  const buildArticle = useCallback((status: MethodArticle["status"]) => {
    if (!selected) return null;
    return {
      ...selected,
      slug: status === "published" ? slugify(title) : selected.slug,
      title: title.trim(),
      excerpt: excerpt.trim(),
      content,
      tags: tags.split(",").map((item) => item.trim()).filter(Boolean).slice(0, 12),
      status,
      updatedAt: new Date().toISOString(),
      version: status === "published" ? selected.version + 1 : selected.version
    } satisfies MethodArticle;
  }, [content, excerpt, selected, tags, title]);

  const persistDraft = useCallback(async () => {
    const article = buildArticle("draft");
    if (!article) return false;
    const n = editNumber.current;
    setSaveMessage("Saving…");
    const ok = await saveMethod(article);
    if (n !== editNumber.current) return false;
    setSaveMessage(ok ? "Saved at " + new Date().toLocaleTimeString("en-SG", { hour: "2-digit", minute: "2-digit" }) : "Not saved · check connection or version");
    setDirty(!ok);
    return ok;
  }, [buildArticle, saveMethod]);

  useEffect(() => {
    if (!hydrated || !selected || selected.status !== "draft" || !dirty) return;
    const timer = window.setTimeout(() => {
      setSaveMessage("Saving…");
      persistDraft();
    }, 900);
    return () => window.clearTimeout(timer);
  }, [content, dirty, excerpt, hydrated, persistDraft, selected, tags, title]);

  function markChanged(update: () => void) {
    editNumber.current++;
    update();
    setDirty(true);
    setSaveMessage("Unsaved changes");
  }

  function switchCollection(next: Collection) {
    setCollection(next);
    setQuery("");
    const first = next === "active" ? activeDrafts[0] : trashDrafts[0];
    if (first) selectDraft(first.id);
    else {
      setSelectedId("");
      replaceDraftUrl();
    }
  }

  async function moveToTrash() {
    if (!selected) return;
    if (!await archiveMethod(selected.id)) return setFailure("Move failed. Please retry.");
    setCollection("trash");
    setSaveMessage("Moved to trash");
  }

  async function restore() {
    if (!selected) return;
    if (!await restoreMethod(selected.id)) return setFailure("Restore failed. Please retry.");
    setCollection("active");
    setSaveMessage("Restored to active drafts");
  }

  async function deletePermanently() {
    if (!selected || !window.confirm(`Delete “${selected.title}” permanently? This cannot be undone.`)) return;
    const next = trashDrafts.find((item) => item.id !== selected.id);
    if (!await deleteMethod(selected.id)) return setFailure("Delete failed. Please retry.");
    if (next) selectDraft(next.id);
    else {
      setSelectedId("");
      replaceDraftUrl();
    }
  }

  async function publish() {
    const article = buildArticle("published");
    if (!article) return;
    const result = methodArticleSchema.safeParse(article);
    if (!result.success) {
      setSaveMessage(result.error.issues[0]?.message ?? "Complete the required fields before publishing.");
      return;
    }
    setDirty(false);
    setSaveMessage("Publishing…");
    if (!await saveMethod(article)) {
      setDirty(true);
      setFailure("Publication failed. Check the connection or choose a different title.");
      return;
    }
    router.push(`/methods/${article.slug}`);
  }

  async function leaveDraft(action: () => void) {
    setFailure("");
    if (!dirty || await persistDraft()) action();
  }

  const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0;

  return (
    <main className="page narrow drafts-page">
      <header className="drafts-header">
        <div className="stack">
          <Link className="back-link" href="/methods">← Back to Methods</Link>
          <div className="eyebrow">WRITING WORKSPACE</div>
          <h1>Drafts</h1>
          <p>{canPublish ? "Write, organize, and publish research notes." : "Your notes are visible to you and Li Lab administrators."}</p>
        </div>
        <div className="status">{cloudMode ? "CLOUD" : "LOCAL"} WORKSPACE<br />{String(activeDrafts.length).padStart(2, "0")} ACTIVE · {String(trashDrafts.length).padStart(2, "0")} IN TRASH</div>
      </header>

      {(failure || loadError) && <p role="alert" className="auth-message error">{failure || "Could not load notes. Reload to retry."}</p>}
      <section className="draft-workspace" aria-label="Private Methods draft workspace">
        <aside className="draft-rail">
          <button className="new-draft-button" type="button" disabled={!hydrated} onClick={() => leaveDraft(createDraft)}>+ New draft</button>
          <label className="draft-search"><span className="sr-only">Search drafts</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search drafts…" /></label>
          <div className="draft-filters" role="tablist" aria-label="Draft collections">
            <button className={collection === "active" ? "active" : ""} type="button" role="tab" aria-selected={collection === "active"} onClick={() => leaveDraft(() => switchCollection("active"))}>ACTIVE · {String(activeDrafts.length).padStart(2, "0")}</button>
            <button className={collection === "trash" ? "active" : ""} type="button" role="tab" aria-selected={collection === "trash"} onClick={() => leaveDraft(() => switchCollection("trash"))}>TRASH · {String(trashDrafts.length).padStart(2, "0")}</button>
          </div>
          <div className="draft-list">
            {visibleDrafts.map((article) => (
              <button className={`draft-list-item ${article.id === selectedId ? "selected" : ""}`} type="button" key={article.id} onClick={() => leaveDraft(() => selectDraft(article.id))}>
                <strong><span aria-hidden="true" />{article.title}</strong>
                <small>{article.status === "archived" ? "Moved to trash" : formatUpdated(article.updatedAt)}</small>
              </button>
            ))}
            {hydrated && !visibleDrafts.length ? <div className="draft-list-empty">{query ? "No drafts match this search." : collection === "active" ? "No active drafts yet." : "Trash is empty."}</div> : null}
          </div>
        </aside>

        <div className="draft-editor">
          {!hydrated ? <div className="draft-editor-empty"><div><div className="eyebrow">LOADING WORKSPACE</div><p>Restoring your private drafts…</p></div></div> : !selected ? (
            <div className="draft-editor-empty">
              <div className="eyebrow">{collection === "trash" ? "Trash" : "My notes"}</div>
              <h2>{collection === "trash" ? "Archived notes can be restored here." : "Select a draft or start a new note."}</h2>
            </div>
          ) : (
            <>
              <div className="draft-editor-bar">
                <span className="meta">CURRENT DRAFT · {selected.title}</span>
                <div className="draft-editor-actions">
                  <span className={`save-state ${dirty ? "unsaved" : ""}`} role="status">{saveMessage}</span>
                  {selected.status === "draft" ? <button className="danger-link" type="button" onClick={() => leaveDraft(moveToTrash)}>Move to trash</button> : null}
                </div>
              </div>

              <div className="draft-fields">
                <label className="control"><span className="label">Title</span><input className="draft-title-input" value={title} disabled={selected.status === "archived"} onChange={(event) => markChanged(() => setTitle(event.target.value))} /></label>
                <div className="draft-meta-fields">
                  <label className="control"><span className="label">Excerpt</span><input className="draft-line-input" value={excerpt} disabled={selected.status === "archived"} onChange={(event) => markChanged(() => setExcerpt(event.target.value))} /></label>
                  <label className="control"><span className="label">Topics · comma separated</span><input className="draft-line-input" value={tags} disabled={selected.status === "archived"} onChange={(event) => markChanged(() => setTags(event.target.value))} /></label>
                </div>
              </div>

              <div className="draft-mode-bar">
                <div className="draft-mode-tabs" role="tablist" aria-label="Editor mode">
                  <button className={editorMode === "edit" ? "active" : ""} type="button" role="tab" aria-selected={editorMode === "edit"} onClick={() => setEditorMode("edit")}>EDIT</button>
                  <button className={editorMode === "preview" ? "active" : ""} type="button" role="tab" aria-selected={editorMode === "preview"} onClick={() => setEditorMode("preview")}>PREVIEW</button>
                </div>
                <span className="meta">MARKDOWN · {wordCount} WORDS</span>
              </div>

              <div className="draft-content">
                {editorMode === "edit" ? <textarea aria-label="Markdown content" value={content} disabled={selected.status === "archived"} onChange={(event) => markChanged(() => setContent(event.target.value))} spellCheck /> : <Markdown>{content}</Markdown>}
              </div>

              <div className="draft-footer-actions">
                <span className="meta">{selected.status === "archived" ? "RECOVERABLE DRAFT" : "VISIBLE TO YOU AND ADMINS"}</span>
                <div className="tag-list">
                  {selected.status === "archived" ? <><button className="button ghost" type="button" onClick={restore}>Restore</button><button className="button danger" type="button" onClick={deletePermanently}>Delete permanently</button></> : <><button className="button ghost" type="button" onClick={persistDraft}>Save draft</button>{canPublish && <button className="button primary" type="button" onClick={publish}>Publish →</button>}</>}
                </div>
              </div>
            </>
          )}
        </div>
      </section>
    </main>
  );
}

export function DraftsClient() {
  return <Suspense fallback={<main className="page"><div className="empty-state">Opening private workspace…</div></main>}><DraftWorkspace /></Suspense>;
}
