import { ApiError } from "@/services/api";

export interface ValidationDetailItem {
  field?: string;
  path?: string;
  message?: string;
}

/** Ambil pesan error spesifik pertama dari backend (terutama 422 VALIDATION_ERROR). */
export function getApiErrorMessage(err: unknown, fallback = "Terjadi kesalahan."): string {
  if (err instanceof ApiError) {
    if (Array.isArray(err.details) && err.details.length > 0) {
      const first = err.details[0] as ValidationDetailItem | undefined;
      if (typeof first?.message === "string" && first.message.trim()) {
        return first.message;
      }
    }
    return err.message || fallback;
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

/** Petakan err.details[] menjadi dictionary { [fieldName]: message }. */
export function getFieldErrors(err: unknown): Record<string, string> {
  const map: Record<string, string> = {};
  if (!(err instanceof ApiError) || !Array.isArray(err.details)) return map;

  for (const raw of err.details) {
    const item = raw as ValidationDetailItem | undefined;
    const key = item?.field || item?.path;
    if (key && typeof item?.message === "string" && item.message.trim() && !map[key]) {
      map[key] = item.message;
    }
  }
  return map;
}

export const INPUT_ERROR_CLASS =
  "border-red-500 focus:border-red-500 focus:ring-red-500/20";