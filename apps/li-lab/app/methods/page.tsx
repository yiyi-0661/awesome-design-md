"use client";

import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { ModePill, useWorkspace } from "@/components/workspace-store";

export default function MethodsPage() {
  const { methods, hydrated, user } = useWorkspace();
  const published = methods.filter((item) => item.status === "published");
  const draftCount = methods.filter((item) => item.status === "draft").length;
  return (
    <main className="page narrow methods-page">
      <PageHeader eyebrow="READING NOTE LIBRARY" title="Methods" intro="Ideas become useful when they can be revisited, questioned, and connected." status={`${published.length} PUBLISHED NOTES\nCOLLABORATIVE WORKSPACE`} />
      <div className="toolbar">
        <ModePill />
        {user?.role === "admin" && user.id !== "demo-owner" && <Link className="text-link" href="/workspace">Workspace overview →</Link>}
        <Link className="button primary" href="/methods/drafts?new=1">Write a new note →</Link>
      </div>
      {published.map((article) => (
        <article className="method-row" key={article.id}>
          <div className="stack"><div className="meta">{new Date(article.updatedAt).toLocaleDateString("en-SG")}<br />V{article.version} · {article.author}</div><div className="tag-list">{article.tags.map((tag) => <span className="tag" key={tag}>{tag}</span>)}</div></div>
          <div className="row-copy"><h2><Link href={`/methods/${article.slug}`}>{article.title}</Link></h2><p>{article.excerpt}</p><Link className="text-link" href={`/methods/${article.slug}`}>Open reading note →</Link></div>
        </article>
      ))}
      <Link className="drafts-entry" href="/methods/drafts" aria-label={`Open private drafts workspace, ${draftCount} active drafts`}>
        <span>DRAFTS</span><strong>{hydrated ? String(draftCount).padStart(2, "0") : "··"}</strong>
      </Link>
    </main>
  );
}
