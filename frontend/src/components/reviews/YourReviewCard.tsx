import { Star } from "lucide-react";
import UserAvatar from "@/components/shared/UserAvatar";
import { useAuth } from "@/context/AuthContext";
import type { OwnReview } from "@/types/api";

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diffMs / 60_000);
  if (min < 1) return "Just now";
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const days = Math.floor(hr / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

interface YourReviewCardProps {
  review: OwnReview;
  isHidden: boolean;
  onEditFocus: () => void;
  onDeleteClick: () => void;
}

export default function YourReviewCard({
  review,
  isHidden,
  onEditFocus,
  onDeleteClick,
}: YourReviewCardProps) {
  const { user } = useAuth();

  return (
    <section className="rounded-xl border border-gray-300 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-bold text-navy-900">
          Your current review
        </h2>
        {review.visibility === "private" && (
          <span className="rounded-full border border-gray-300 bg-page px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
            Private
          </span>
        )}
      </div>

      <div className="mt-3 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <UserAvatar
            username={user?.username ?? "you"}
            displayName={user?.displayName}
            avatarUrl={user?.avatarUrl}
            size="sm"
          />
          <div className="min-w-0">
            <p className="text-sm font-bold text-navy-900">You</p>
            <p className="text-xs text-slate-600">
              {formatRelativeTime(review.updatedAt || review.createdAt)}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1 text-sm font-semibold text-gold">
          <Star size={14} className="fill-gold text-gold" />
          <span>{review.rating.toFixed(1)}</span>
        </div>
      </div>

      <div className="mt-3">
        {review.body ? (
          <p className="whitespace-pre-line text-sm text-navy-900">
            {review.body}
          </p>
        ) : (
          <p className="text-sm italic text-slate-600">
            Rated without a written review
          </p>
        )}
      </div>

      <div className="mt-4 flex items-center gap-4 border-t border-gray-200 pt-3 text-sm">
        {!isHidden && (
          <button
            type="button"
            onClick={onEditFocus}
            className="font-semibold text-brand hover:text-brand-dark"
          >
            Edit review
          </button>
        )}
        <button
          type="button"
          onClick={onDeleteClick}
          className="font-medium text-slate-600 transition hover:text-red-600"
        >
          Delete
        </button>
      </div>

      <p className="mt-2 text-xs text-slate-600">
        Only the review author can edit or delete it.
      </p>
    </section>
  );
}