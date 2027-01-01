import { z } from "zod";
import { currentUser, createSupabaseServiceClient } from "@/lib/server/supabase";

const entry = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  note: z.string().trim().max(120).default("")
});

async function access(request: Request) {
  const user = await currentUser();
  if (!user?.canManageAccess) return new Response(null, { status: user ? 403 : 401 });
  const table = createSupabaseServiceClient().from("admin_emails");
  if (request.method !== "GET") {
    if (!request.headers.get("content-type")?.startsWith("application/json") ||
        (request.headers.has("origin") && request.headers.get("origin") !== new URL(request.url).origin)) {
      return new Response(null, { status: 403 });
    }
    const parsed = entry.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return new Response(null, { status: 400 });
    const { error } = request.method === "DELETE"
      ? await table.delete().eq("email", parsed.data.email)
      : await table.upsert(parsed.data, { onConflict: "email" });
    if (error) return new Response(null, { status: 500 });
  }
  const { data, error } = await table.select("email,note").order("email");
  if (error) return new Response(null, { status: 500 });
  return Response.json(data, { headers: { "Cache-Control": "private, no-store" } });
}

export { access as GET, access as PUT, access as DELETE };
