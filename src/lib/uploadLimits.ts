/** Browser-side limit for demo stability (avoid OOM on huge sheets). */
export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

export const MAX_UPLOAD_LABEL = "25 MB";

export function isAllowedInventoryFilename(name: string): boolean {
  return /\.(csv|xls|xlsx)$/i.test(name.trim());
}
