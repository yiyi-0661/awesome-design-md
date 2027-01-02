import { requireWorkspacePage } from "@/components/private-workspace";
import { UpdatesClient } from "./updates-client";

export default async function UpdatesPage() {
  await requireWorkspacePage("/updates");
  return <UpdatesClient />;
}
