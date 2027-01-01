"use client";

import { useWorkspace } from "@/components/workspace-store";
import { demoMethods } from "@/lib/demo-data";
import type { MethodArticle } from "@/lib/types";
import { useState } from "react";

type Entry = { email: string; note: string };

export function AccessList() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function refresh(method: "GET" | "PUT" | "DELETE", entry?: Entry) {
    setBusy(true);
    try {
      const response = await fetch("/api/admin/access", { method, cache: "no-store",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify(entry) });
      if (!response.ok) throw new Error();
      setEntries(await response.json());
      setMessage(method === "GET" ? "" : method === "PUT" ? "已保存，邮箱验证后即生效。" : "已移除管理员权限，账号与笔记保留。");
      return true;
    } catch {
      setMessage("白名单操作失败，请检查登录状态后重试。");
      return false;
    } finally { setBusy(false); }
  }


  return <details className="access-list" onToggle={event => { if (event.currentTarget.open) void refresh("GET"); }}>
    <summary>管理员邮箱白名单</summary>
    <p>可提前添加。已验证的邮箱自动获得管理员权限。再次提交同一邮箱可以更新备注。</p>
    <form onSubmit={async event => {
      event.preventDefault();
      const form = event.currentTarget;
      const data = new FormData(form);
      if (await refresh("PUT", { email: String(data.get("email")), note: String(data.get("note")) })) form.reset();
    }}>
      <input type="email" required name="email" aria-label="管理员邮箱" placeholder="name@example.com" maxLength={254} />
      <input name="note" placeholder="备注（可选）" aria-label="备注" maxLength={120} />
      <button disabled={busy} className="button">添加或更新</button>
    </form>
    <p role="status">{message}</p>
    {entries.map(item => <div className="access-item" key={item.email}>
      <span>{item.email}<small>{item.note}</small></span>
      <button className="danger-link" disabled={busy} onClick={() => {
        if (confirm("移除 " + item.email + " 的管理员权限？")) void refresh("DELETE", item);
      }}>移除</button>
    </div>)}
  </details>;
}

export function ImportLocalNotes() {
  const { hydrated, saveMethod, methods, user } = useWorkspace();
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  if (!user?.canManageAccess || !hydrated) return null;

  async function importNotes() {
    setBusy(true);
    try {
      const local: MethodArticle[] = JSON.parse(localStorage.getItem("li-lab-methods") || "[]");
      const notes = local.filter(note => !demoMethods.some(item => item.id === note.id));
      if (!notes.length) return setNotice("这个浏览器没有历史笔记。");
      if (!confirm("将 " + notes.length + " 篇本机笔记复制到当前账号？原文保留，已发布内容也会先作为草稿导入，管理员可见。")) return;
      let imported = 0;
      for (const note of notes) {
        const slug = "import-" + note.id;
        const key = "li-lab-import:" + user?.id + ":" + note.id;
        if (localStorage.getItem(key) || methods.some(item => item.slug === slug)) continue;
        const id = crypto.randomUUID();
        if (!await saveMethod({ ...note, id, slug, status: note.status === "archived" ? "archived" : "draft" })) throw new Error();
        localStorage.setItem(key, id);
        imported++;
      }
      setNotice("已导入 " + imported + " 篇，重复条目已跳过。");
    } catch { setNotice("导入未完成，本机原文仍保留。请检查后重试。"); }
    finally { setBusy(false); }
  }

  return <div><button type="button" className="login-secondary" disabled={busy} onClick={importNotes}>导入本机历史笔记</button>
    <p role="status">{notice}</p></div>;
}
