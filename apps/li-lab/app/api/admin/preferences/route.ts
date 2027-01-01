import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/server/supabase";
import { getPreferences, updatePreferences } from "@/lib/server/repository";
import { updateSettingsSchema } from "@/lib/validation";

export async function GET() {
  try { await requireAdmin(); return NextResponse.json(await getPreferences()); }
  catch (error) { return failure(error); }
}

export async function PUT(request: Request) {
  try {
    const owner = await requireAdmin();
    const body = await request.json();
    const parsed = updateSettingsSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Invalid settings", details: parsed.error.flatten() }, { status: 400 });
    return NextResponse.json(await updatePreferences(parsed.data, owner.id === "demo-owner" ? undefined : owner.id));
  } catch (error) {
    return failure(error);
  }
}

function failure(error: unknown) {
  const code = error instanceof Error ? error.message : "";
  const status = code === "VERSION_CONFLICT" ? 409 : code === "ADMIN_REQUIRED" ? 403 : code === "LOGIN_REQUIRED" ? 401 : 500;
  return NextResponse.json({ error: status === 500 ? "Preferences unavailable" : code }, { status });
}
