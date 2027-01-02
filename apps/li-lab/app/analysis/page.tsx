import { requireWorkspacePage } from "@/components/private-workspace";
import { analysisConfig } from "@/lib/server/analysis-config";
import { AnalysisClient } from "./analysis-client";

export default async function AnalysisPage() {
  await requireWorkspacePage("/analysis");
  return <AnalysisClient config={analysisConfig()} />;
}
