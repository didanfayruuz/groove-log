import { toast } from "sonner";
import { getApiErrorMessage } from "./validation";

export const notify = {
  success: (title: string, description?: string) =>
    toast.success(title, description ? { description } : undefined),
  info: (title: string, description?: string) =>
    toast.info(title, description ? { description } : undefined),
  warning: (title: string, description?: string) =>
    toast.warning(title, description ? { description } : undefined),
  error: (errOrTitle: unknown, fallback = "Terjadi kesalahan. Coba lagi.") => {
    const message =
      typeof errOrTitle === "string"
        ? errOrTitle
        : getApiErrorMessage(errOrTitle, fallback);
    toast.error(message);
  },
};