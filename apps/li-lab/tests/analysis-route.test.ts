// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const { analyzePaper, processAnalysisJob } = vi.hoisted(() => ({ analyzePaper: vi.fn(), processAnalysisJob: vi.fn() }));

vi.mock("@/lib/server/analysis", () => ({ analyzePaper }));
vi.mock("@/lib/server/analysis-jobs", () => ({ processAnalysisJob }));
vi.mock("@/lib/server/deepseek", () => ({ hasAnalysisModelConfig: () => true }));
vi.mock("@/lib/server/supabase", () => ({ requireAdmin: async () => ({ id: "demo-owner" }), hasSupabaseServiceConfig: () => true }));

import { GET, POST } from "@/app/api/analysis/jobs/route";

function requestWith(consent: boolean) {
  const form = new FormData();
  form.set("paper", new File(["%PDF-1.4 fixture"], "paper.pdf", { type: "application/pdf" }));
  if (consent) form.set("externalProcessingConsent", "true");
  return new Request("http://localhost/api/analysis/jobs", { method: "POST", body: form });
}

describe("Analysis jobs API", () => {
  beforeEach(() => {
    analyzePaper.mockReset();
    analyzePaper.mockResolvedValue({ id: "job-1", status: "complete" });
    processAnalysisJob.mockReset();
    processAnalysisJob.mockResolvedValue({ id: "88dbf85f-77f8-48d9-a66f-c99edc68504f", status: "complete" });
  });

  it("preserves the authorized upload settings endpoint", async () => {
    expect(await (await GET()).json()).toMatchObject({
      configured: true, uploadMode: "supabase-tus", bucket: "analysis-inputs",
      maxFileBytes: 30 * 1024 * 1024, chunkSize: 6 * 1024 * 1024
    });
  });

  it("rejects external processing without explicit consent", async () => {
    const response = await POST(requestWith(false));
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ error: expect.stringContaining("consent") });
    expect(analyzePaper).not.toHaveBeenCalled();
  });

  it("passes an accepted PDF through the real analysis service boundary", async () => {
    const response = await POST(requestWith(true));
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ result: { id: "job-1", status: "complete" } });
    expect(analyzePaper).toHaveBeenCalledOnce();
  });

  it("starts a storage-backed job using only a lightweight job id", async () => {
    const jobId = "88dbf85f-77f8-48d9-a66f-c99edc68504f";
    const request = new Request("http://localhost/api/analysis/jobs", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jobId })
    });
    const response = await POST(request);
    expect(response.status).toBe(201);
    expect(processAnalysisJob).toHaveBeenCalledWith("demo-owner", jobId);
    expect(JSON.stringify({ jobId }).length).toBeLessThan(100_000);
  });
});
