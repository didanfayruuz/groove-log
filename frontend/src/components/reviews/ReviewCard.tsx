import { Link } from "react-router-dom";
import { Flag, MessageSquare, ThumbsUp } from "lucide-react";
import StarRating from "@/components/shared/StarRating";
import UserAvatar from "@/components/shared/UserAvatar";
import type { Review } from "@/types/api";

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

interface ReviewCardProps {
  review: Review;
  currentUserId?: string;
  likePending?: boolean;
  onLike: (review: Review) => void;
  onOpenComments: (review: Review) => void;
  onOpenReport: (review: Review) => void;
}

export default function ReviewCard({
  review,
  currentUserId,
  likePending = false,
  onLike,
  onOpenComments,
  onOpenReport,
}: ReviewCardProps) {
  const writer = review.author ?? review.user;
  const isOwn = Boolean(currentUserId && writer?.id === currentUserId);
  const likeCount = review.likeCount ?? 0;
  const commentCount = review.commentCount ?? 0;
  const likedByMe = Boolean(review.likedByMe);

  return (
    <article className="rounded-xl border border-gray-300 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {writer ? (
            <Link to={`/users/${writer.username}`}>
              <UserAvatar
                username={writer.username}
                displayName={writer.displayName}
                avatarUrl={writer.avatarUrl}
                size="sm"
              />
            </Link>
          ) : (
            <UserAvatar username="?" size="sm" />
          )}

          <div className="min-w-0">
            {writer ? (
              <Link
                to={`/users/${writer.username}`}
                className="block truncate text-sm font-bold text-navy-900 hover:text-brand"
              >
                {writer.displayName || writer.username}
              </Link>
            ) : (
              <span className="text-sm font-bold text-navy-900">Member</span>
            )}
            <p className="text-xs text-slate-600">
              {formatRelativeTime(review.createdAt)}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <StarRating value={review.rating} size={15} />
          <span className="text-sm font-semibold text-gold">
            {review.rating.toFixed(1)}
          </span>
        </div>
      </div>

      <div className="mt-3">
        {review.body ? (
          <p className="whitespace-pre-line text-sm leading-relaxed text-navy-900">
            {review.body}
          </p>
        ) : (
          <p className="text-sm italic text-slate-600">
            Rated without a written review
          </p>
        )}
      </div>

      <div className="mt-3 flex items-center justify-end gap-4 border-t border-gray-200 pt-2.5 text-xs text-slate-600">
        {!isOwn && (
          <button
            type="button"
            disabled={likePending}
            onClick={() => onLike(review)}
            className={`inline-flex items-center gap-1 transition hover:text-brand disabled:opacity-50 ${
              likedByMe ? "font-semibold text-brand" : ""
            }`}
          >
            <ThumbsUp size={13} className={likedByMe ? "fill-brand" : ""} />
            <span>Like{likeCount > 0 ? ` (${likeCount})` : ""}</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => onOpenComments(review)}
          className="inline-flex items-center gap-1 transition hover:text-brand"
        >
          <MessageSquare size={13} />
          <span>Comment{commentCount > 0 ? ` (${commentCount})` : ""}</span>
        </button>

        {!isOwn && (
          <button
            type="button"
            onClick={() => onOpenReport(review)}
            className="inline-flex items-center gap-1 transition hover:text-red-600"
          >
            <Flag size={13} />
            <span>Report</span>
          </button>
        )}
      </div>
    </article>
  );
}