import { redirect } from "next/navigation";
import { currentUser } from "@/lib/server/supabase";

export async function PrivateWorkspace({ children, next }: { children: React.ReactNode; next: string }) {
  const user = await currentUser();
  if (!user) {
    redirect(`/login?next=${encodeURIComponent(next)}`);
  }
  if (!next.startsWith("/methods/") && user.role !== "admin") redirect("/methods");
  return children;
}
