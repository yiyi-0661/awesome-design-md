// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { currentUser } from "@/lib/server/supabase";
import { requireWorkspacePage } from "@/components/private-workspace";
import { proxy } from "@/proxy";

const client = vi.hoisted(() => ({
  auth: { getSession: vi.fn(), getUser: vi.fn() },
  rpc: vi.fn()
}));
vi.mock("@supabase/ssr", () => ({ createServerClient: () => client }));
vi.mock("next/headers", () => ({ cookies: async () => ({ getAll: () => [] }) }));
vi.mock("next/navigation", () => ({ redirect: (path: string) => { throw new Error("redirect:" + path); } }));

describe("workspace navigation", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.test");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "test");
    client.auth.getSession.mockResolvedValue({ data: { session: { access_token: "test-session" } } });
    client.auth.getUser.mockResolvedValue({ data: { user: { id: "reader", email: "reader@example.org", email_confirmed_at: "2026-01-01" } } });
    client.rpc.mockResolvedValue({ data: "admin" });
  });
  afterEach(() => { vi.resetAllMocks(); vi.unstubAllEnvs(); });

  it("redirects guests without a remote lookup and keeps the requested draft", async () => {
    client.auth.getSession.mockResolvedValue({ data: { session: null } });
    const res = await proxy(new NextRequest("https://example.test/methods/drafts?draft=abc"));
    expect(new URL(res.headers.get("location")!).searchParams.get("next")).toBe("/methods/drafts?draft=abc");
    expect(await currentUser()).toBeNull();
    expect(client.auth.getUser).not.toHaveBeenCalled();
    expect(client.rpc).not.toHaveBeenCalled();
  });

  it("checks identity just once and starts the role lookup before identity resolves", async () => {
    await proxy(new NextRequest("https://example.test/analysis"));
    const identity = Promise.withResolvers<unknown>();
    client.auth.getUser.mockReturnValueOnce(identity.promise);
    const result = currentUser();
    await vi.waitFor(() => expect(client.rpc).toHaveBeenCalledWith("workspace_access"));
    expect(client.auth.getUser).toHaveBeenCalledExactlyOnceWith("test-session");
    identity.resolve({ data: { user: null }, error: new Error("expired") });
    expect(await result).toBeNull();
  });

  it.each(["/analysis", "/updates"])("rechecks access to %s after an admin is removed", async path => {
    await requireWorkspacePage(path);
    client.rpc.mockResolvedValue({ data: "member" });
    await expect(requireWorkspacePage(path)).rejects.toThrow("redirect:/methods");
    await requireWorkspacePage("/methods/drafts");
  });
});
