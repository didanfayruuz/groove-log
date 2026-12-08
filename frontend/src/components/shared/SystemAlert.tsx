import type { ReactNode } from "react";
import { Link } from "react-router-dom";

export type SystemAlertVariant = "success" | "info" | "warning" | "error";

const VARIANT_STYLES: Record<
  SystemAlertVariant,
  { container: string; title: string; body: string; action: string }
> = {
  success: {
    container: "border-emerald-300 bg-emerald-50",
    title: "text-emerald-900",
    body: "text-emerald-800",
    action: "text-emerald-800 hover:text-emerald-950",
  },
  info: {
    container: "border-blue-300 bg-blue-50",
    title: "text-blue-900",
    body: "text-blue-800",
    action: "text-blue-800 hover:text-blue-950",
  },
  warning: {
    container: "border-amber-300 bg-amber-50",
    title: "text-amber-900",
    body: "text-amber-800",
    action: "text-amber-800 hover:text-amber-950",
  },
  error: {
    container: "border-red-300 bg-red-50",
    title: "text-red-800",
    body: "text-red-700",
    action: "text-red-800 hover:text-red-950",
  },
};

interface SystemAlertProps {
  variant?: SystemAlertVariant;
  title: string;
  description?: ReactNode;
  actionLabel?: string;
  actionTo?: string;
  onAction?: () => void;
  className?: string;
}

export default function SystemAlert({
  variant = "info",
  title,
  description,
  actionLabel,
  actionTo,
  onAction,
  className = "",
}: SystemAlertProps) {
  const styles = VARIANT_STYLES[variant];

  return (
    <div
      role={variant === "error" || variant === "warning" ? "alert" : "status"}
      className={`flex items-center justify-between gap-4 rounded-xl border px-4 py-3 ${styles.container} ${className}`}
    >
      <div className="min-w-0 space-y-0.5">
        <p className={`text-sm font-semibold ${styles.title}`}>{title}</p>
        {description && <p className={`text-xs ${styles.body}`}>{description}</p>}
      </div>

      {actionLabel &&
        (actionTo ? (
          <Link to={actionTo} className={`shrink-0 text-xs font-semibold ${styles.action}`}>
            {actionLabel}
          </Link>
        ) : onAction ? (
          <button
            type="button"
            onClick={onAction}
            className={`shrink-0 text-xs font-semibold ${styles.action}`}
          >
            {actionLabel}
          </button>
        ) : null)}
    </div>
  );
}