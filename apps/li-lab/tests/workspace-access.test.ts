// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { currentUser, createSupabaseServiceClient } from "@/lib/server/supabase";
import { GET, PUT, DELETE } from "@/app/api/admin/access/route";
import { GET as config } from "@/app/api/analysis/jobs/route";
import { GET as preferences } from "@/app/api/admin/preferences/route";

vi.mock("@/lib/server/supabase", async importOriginal => {
  const actual = await importOriginal<typeof import("@/lib/server/supabase")>();
  return { ...actual, currentUser: vi.fn(), createSupabaseServiceClient: vi.fn(),
    requireAdmin: vi.fn(async () => { throw new Error("ADMIN_REQUIRED"); }) };
});

describe("workspace boundaries", () => {
  it.each([GET, PUT, DELETE])("denies access to the owner list for guests and email admins", async handler => {
    const request = new Request("https://example.org/api/admin/access");
    vi.mocked(currentUser).mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ id: "friend", role: "admin", canManageAccess: false });
    expect((await handler(request)).status).toBe(401);
    expect((await handler(request)).status).toBe(403);
    expect(createSupabaseServiceClient).not.toHaveBeenCalled();
  });
  it("does not expose analysis config or preferences to members", async () => {
    expect((await config()).status).toBe(403);
    expect((await preferences()).status).toBe(403);
  });
});
