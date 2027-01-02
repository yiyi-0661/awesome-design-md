import { ANALYSIS_MAX_FILE_BYTES } from "../pdf-upload";
import { hasAnalysisModelConfig } from "./deepseek";
import { hasSupabaseServiceConfig } from "./supabase";

export const ANALYSIS_BUCKET = "analysis-inputs";
export const ANALYSIS_TUS_CHUNK_SIZE = 6 * 1024 * 1024;

// Only return browser-safe settings, after the caller has checked admin access.
export function analysisConfig() {
  const storage = hasSupabaseServiceConfig();
  return {
    configured: hasAnalysisModelConfig(),
    provider: "DeepSeek",
    model: process.env.LLM_MODEL ?? process.env.DEEPSEEK_MODEL ?? "deepseek-flash",
    maxFileBytes: ANALYSIS_MAX_FILE_BYTES,
    uploadMode: storage ? "supabase-tus" : "direct-form",
    supabaseUrl: storage ? process.env.NEXT_PUBLIC_SUPABASE_URL : undefined,
    bucket: storage ? ANALYSIS_BUCKET : undefined,
    chunkSize: ANALYSIS_TUS_CHUNK_SIZE
  } as const;
}

export type AnalysisConfig = ReturnType<typeof analysisConfig>;
