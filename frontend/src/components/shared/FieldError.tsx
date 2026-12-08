import { AlertCircle } from "lucide-react";

export default function FieldError({ message }: { message?: string | null }) {
  if (!message) return null;

  return (
    <p
      role="alert"
      className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600"
    >
      <AlertCircle size={13} className="shrink-0" />
      <span>{message}</span>
    </p>
  );
}