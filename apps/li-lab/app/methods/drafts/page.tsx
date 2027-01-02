import { requireWorkspacePage } from "@/components/private-workspace";
import { DraftsClient } from "./drafts-client";

export default async function DraftsPage() {
  await requireWorkspacePage("/methods/drafts");
  return <DraftsClient />;
}
