import { describe, expect, it } from "vitest";
import { githubIdentity, isOwnerUser, safeNextPath, workspaceUser } from "@/lib/auth";

const owner = {
  identities: [{ provider: "github", identity_data: { provider_id: "129417133", user_name: "yiyi-0661" } }],
  user_metadata: {}
};

describe("owner authentication helpers", () => {
  it("reads the trusted GitHub identity", () => {
    expect(githubIdentity(owner as never)).toEqual({ id: "129417133", login: "yiyi-0661" });
    expect(isOwnerUser(owner as never, "129417133")).toBe(true);
    expect(isOwnerUser(owner as never, "999")).toBe(false);
  });

  it("rejects self-assigned metadata when GitHub identity is absent", () => {
    expect(githubIdentity({ identities: [], user_metadata: { provider_id: "7", user_name: "reader" } } as never)).toEqual({ id: "", login: "" });
  });

  it("never grants whitelist management to an email session, even on a linked account", () => {
    const linked = { ...owner, id: "abc", email: "test@example.org", email_confirmed_at: "2026-10-15" } as never;
    expect(workspaceUser(linked, "admin")).toEqual({ id: "abc", role: "admin", canManageAccess: false });
    expect(workspaceUser(linked, "github")?.canManageAccess).toBe(true);
    expect(workspaceUser(linked, null)).toBeNull();
    expect(workspaceUser(owner as never, "admin")).toBeNull();
    expect(workspaceUser({ identities: [] } as never, "github")).toBeNull();
  });

  it("accepts only local redirect paths", () => {
    expect(safeNextPath("/updates?tab=dna")).toBe("/updates?tab=dna");
    expect(safeNextPath("https://attacker.example")).toBe("/methods/drafts");
    expect(safeNextPath("//attacker.example")).toBe("/methods/drafts");
    expect(safeNextPath("/\\attacker.example")).toBe("/methods/drafts");
    expect(safeNextPath("/.//other.example")).toBe("/methods/drafts");
    expect(safeNextPath(null, "/analysis")).toBe("/analysis");
  });
});
