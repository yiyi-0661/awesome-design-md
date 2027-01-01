import { currentUser } from "@/lib/server/supabase";

export async function GET() {
  const user = await currentUser();
  return Response.json(user, { headers: { "Cache-Control": "private, no-store" } });
}
