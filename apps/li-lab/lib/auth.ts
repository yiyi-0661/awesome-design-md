import type { User } from "@supabase/supabase-js";

export const DEFAULT_OWNER_GITHUB_ID = "129417133";

export function safeNextPath(value: string | null | undefined, fallback = "/methods/drafts") {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return fallback;
  const resolved = new URL(value, "https://li-lab.local");
  if (resolved.origin !== "https://li-lab.local" || resolved.pathname.startsWith("//")) return fallback;
  return `${resolved.pathname}${resolved.search}${resolved.hash}`;
}

export function githubIdentity(user: Pick<User, "identities" | "user_metadata"> | null | undefined) {
  if (!user) return { id: "", login: "" };
  const githubIdentity = user.identities?.find((identity) => identity.provider === "github");
  const identityData = githubIdentity?.identity_data ?? {};

  return {
    id: String(githubIdentity?.id ?? identityData.provider_id ?? ""),
    login: String(identityData.user_name ?? identityData.preferred_username ?? "")
  };
}

export function isOwnerUser(
  user: Pick<User, "identities" | "user_metadata"> | null | undefined,
  ownerGithubId = process.env.OWNER_GITHUB_ID ?? DEFAULT_OWNER_GITHUB_ID
) {
  const identity = githubIdentity(user);
  return Boolean(identity.id && identity.id === ownerGithubId);
}

export type WorkspaceUser = {
  id: string;
  role: "member" | "admin";
  canManageAccess: boolean;
};

export function workspaceUser(user: User, access: unknown): WorkspaceUser | null {
  if (access === "github" && isOwnerUser(user)) return { id: user.id, role: "admin", canManageAccess: true };
  if (!user.email || !user.email_confirmed_at || (access !== "member" && access !== "admin")) return null;
  return { id: user.id, role: access, canManageAccess: false };
}
