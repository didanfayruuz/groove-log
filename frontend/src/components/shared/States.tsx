import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, Inbox } from "lucide-react";

export {
  AlbumCardSkeleton,
  AlbumGridSkeleton,
  AlbumDetailSkeleton,
  FeedItemSkeleton,
  ProfileSkeleton,
  TableSkeleton,
} from "./Skeletons";

interface EmptyStateProps {
  icon?: ReactNode;
  title?: string;
  description?: string;
  actionLabel?: string;
  actionTo?: string;
  onAction?: () => void;
  secondaryActionLabel?: string;
  secondaryActionTo?: string;
  onSecondaryAction?: () => void;
}

export function EmptyState({
  icon,
  title = "Belum ada data",
  description,
  actionLabel,
  actionTo,
  onAction,
  secondaryActionLabel,
  secondaryActionTo,
  onSecondaryAction,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
      {icon !== undefined ? (
        icon
      ) : (
        <Inbox size={36} className="text-slate-400" />
      )}

      <div className="space-y-1">
        <p className="text-base font-bold text-navy-950">{title}</p>
        {description && (
          <p className="mx-auto max-w-md text-sm text-slate-500">{description}</p>
        )}
      </div>

      {(actionLabel || secondaryActionLabel) && (
        <div className="mt-2 flex flex-wrap items-center justify-center gap-2.5">
          {actionLabel &&
            (actionTo ? (
              <Link
                to={actionTo}
                className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-dark"
              >
                {actionLabel}
              </Link>
            ) : (
              <button
                type="button"
                onClick={onAction}
                className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-dark"
              >
                {actionLabel}
              </button>
            ))}

          {secondaryActionLabel &&
            (secondaryActionTo ? (
              <Link
                to={secondaryActionTo}
                className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-navy-900 transition hover:bg-gray-50"
              >
                {secondaryActionLabel}
              </Link>
            ) : (
              <button
                type="button"
                onClick={onSecondaryAction}
                className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-navy-900 transition hover:bg-gray-50"
              >
                {secondaryActionLabel}
              </button>
            ))}
        </div>
      )}
    </div>
  );
}

export function ErrorState({
  message = "Terjadi kesalahan saat memuat data.",
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
      <AlertCircle size={40} className="text-red-500" />
      <p className="text-sm text-slate-600">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark"
        >
          Try again
        </button>
      )}
    </div>
  );
}