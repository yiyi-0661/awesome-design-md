import type { MethodArticle } from "./types";
import { getSupabaseBrowserClient } from "./supabase-browser";

type Row = Pick<MethodArticle, "id" | "slug" | "title" | "excerpt" | "content" | "tags" | "version"> & {
  state: MethodArticle["status"]; updated_at: string; author_id: string; source_analysis_id: string | null;
};

export function fromRow({ state, updated_at, author_id, source_analysis_id, ...rest }: Row): MethodArticle {
  return { ...rest, status: state, updatedAt: updated_at, author: "Li Lab member",
    authorId: author_id, sourceAnalysisId: source_analysis_id ?? undefined };
}

export async function loadMethods(uid?: string) {
  const query = getSupabaseBrowserClient().from("method_articles")
    .select("id,slug,title,excerpt,content,tags,version,state,updated_at,author_id,source_analysis_id");
  const { data, error } = await (uid ? query.or(`state.eq.published,author_id.eq.${uid}`) : query.eq("state", "published"));
  if (error) throw error;
  return (data as Row[]).map(fromRow);
}

export async function writeMethod(uid: string, article: MethodArticle, previous?: MethodArticle, remove = false) {
  const table = getSupabaseBrowserClient().from("method_articles");
  const row = { id: article.id, slug: article.slug, title: article.title, excerpt: article.excerpt,
    content: article.content, tags: article.tags, state: article.status,
    updated_at: article.updatedAt, version: article.version, author_id: uid, updated_by: uid,
    published_at: article.status === "published" ? article.updatedAt : null,
    source_analysis_id: article.sourceAnalysisId ?? null };
  const query = previous
    ? (remove ? table.delete() : table.update(row)).eq("id", article.id).eq("author_id", uid).eq("version", previous.version)
    : table.insert(row);
  const { error } = await query.select("id").single();
  if (error) throw error;
}
