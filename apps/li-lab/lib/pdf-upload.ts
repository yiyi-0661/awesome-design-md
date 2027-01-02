// Shared by the browser file picker and the upload API, without loading Zod in the picker.
export const ANALYSIS_MAX_FILE_BYTES = 30 * 1024 * 1024;

export function isTextPdf(file: Pick<File, "name" | "type" | "size">) {
  const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  return isPdf && file.size > 0 && file.size <= ANALYSIS_MAX_FILE_BYTES;
}
