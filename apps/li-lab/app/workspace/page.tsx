import { redirect } from "next/navigation";
import Link from "next/link";
import { currentUser, createSupabaseServerClient } from "@/lib/server/supabase";
import { Markdown } from "@/components/markdown";
import type { AnalysisResult } from "@/lib/types";

export default async function WorkspaceOverview() {
  const user = await currentUser();
  if (!user) redirect("/login?next=/workspace");
  if (user.role !== "admin" || user.id === "demo-owner") redirect("/methods");
  const client = await createSupabaseServerClient();
  const [notes, jobs] = await Promise.all([
    client.from("method_articles").select("id,title,author_id,updated_at,state,content").order("updated_at", { ascending: false }),
    client.from("analysis_jobs").select("id,owner_id,result").eq("state", "complete")
      .gt("result_expires_at", new Date().toISOString()).not("result","is",null).order("completed_at", { ascending: false })
  ]);
  const author = (id: string) => id === user.id ? "You" : "Member · " + id.slice(0,8);
  return <main className="page narrow stack">
    <Link className="text-link" href="/methods">← Methods</Link>
    <div className="meta">Administrators · Read only</div>
    <h1 className="section-title">Workspace</h1>
    <h2>All notes</h2>
    {notes.error ? <p>Could not load notes.</p> : !notes.data.length ? <p>No notes yet.</p> :
      notes.data.map(note => <details key={note.id}>
        <summary>{note.title || "Untitled"} · <span className="meta">{author(note.author_id)} · {note.state} · {note.updated_at.slice(0,10)}</span></summary>
        <Markdown>{note.content}</Markdown>
      </details>)}
    <h2>Recent analyses</h2>
    {jobs.error ? <p>Could not load analyses.</p> : !jobs.data.length ? <p>No unexpired results.</p> :
      jobs.data.map(job => {
        const result = job.result as AnalysisResult;
        return <details key={job.id}>
          <summary>{result.title} · <span className="meta">{author(job.owner_id)}</span></summary>
          <h3>{result.coreMethod.heading}</h3><p>{result.coreMethod.body}</p>
          {result.coreMethod.evidence.map((text, i) => <p key={i}>{text}</p>)}
          {Object.entries({ "Reference origins": result.referenceOrigins, "Related papers": result.relatedPapers }).map(([label, entries]) =>
            <section key={label}><h3>{label}</h3>{entries.map((entry,i) => <p key={i}>{entry.title} · {entry.relation} · {entry.doi}<br />{entry.note}</p>)}</section>)}
          {result.limitations?.map((text,i) => <p key={i}>{text}</p>)}
        </details>;
      })}
  </main>;
}
