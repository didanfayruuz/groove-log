import { Flag, Heart, MessageSquare, Star } from "lucide-react";
import { Link } from "react-router-dom";
import UserAvatar from "@/components/shared/UserAvatar";
import type { Review } from "@/types/api";

export function formatRelativeTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return "just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour}h ago`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

interface ReviewCardProps {
  review: Review;
  currentUserId?: string;
  onLikeToggle: (review: Review) => void;
  onOpenComments: (review: Review) => void;
  onOpenReport: (review: Review) => void;
  likePending?: boolean;
}

export default function ReviewCard({
  review,
  currentUserId,
  onLikeToggle,
  onOpenComments,
  onOpenReport,
  likePending = false,
}: ReviewCardProps) {
  const author = review.author ?? review.user;
  const username = author?.username ?? "member";
  const displayName = author?.displayName || username;
  const isOwnReview = Boolean(currentUserId && author?.id === currentUserId);
  const likeCount = review.likeCount ?? 0;
  const commentCount = review.commentCount ?? 0;
  const liked = Boolean(review.likedByMe);

  return (
    <article
      aria-label={`Review by ${displayName}`}
      className="rounded-xl border border-gray-200 bg-white p-4 transition hover:border-gray-300"
    >
      <header className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            to={`/users/${encodeURIComponent(username)}`}
            className="shrink-0 rounded-full focus:outline-none focus:ring-2 focus:ring-brand/30"
          >
            <UserAvatar
              username={username}
              displayName={author?.displayName}
              avatarUrl={author?.avatarUrl}
              size="md"
            />
          </Link>
          <div className="min-w-0">
            <Link
              to={`/users/${encodeURIComponent(username)}`}
              className="block truncate text-sm font-semibold text-navy-950 hover:text-brand"
            >
              {displayName}
            </Link>
            <time
              dateTime={review.createdAt}
              title={new Date(review.createdAt).toLocaleString()}
              className="block text-xs text-slate-500"
            >
              {formatRelativeTime(review.createdAt)}
            </time>
          </div>
        </div>

        <div
          aria-label={`Rated ${review.rating.toFixed(1)} out of 5`}
          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-600"
        >
          <Star size={13} className="fill-amber-400 text-amber-400" aria-hidden="true" />
          <span>{review.rating.toFixed(1)}</span>
        </div>
      </header>

      {review.body ? (
        <blockquote className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700">
          {review.body}
        </blockquote>
      ) : (
        <p className="mt-3 text-xs italic text-slate-400">Rated without written review.</p>
      )}

      <footer className="mt-3 flex items-center justify-end gap-4 border-t border-gray-100 pt-2.5 text-xs font-medium text-slate-500">
        <button
          type="button"
          onClick={() => onLikeToggle(review)}
          disabled={likePending}
          aria-pressed={liked}
          className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 transition hover:bg-gray-100 disabled:opacity-50 ${
            liked ? "text-red-600" : "text-slate-500 hover:text-navy-900"
          }`}
        >
          <Heart
            size={14}
            className={liked ? "fill-red-500 text-red-500" : ""}
            aria-hidden="true"
          />
          <span>{likeCount > 0 ? `Like (${likeCount})` : "Like"}</span>
        </button>

        <button
          type="button"
          onClick={() => onOpenComments(review)}
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-slate-500 transition hover:bg-gray-100 hover:text-navy-900"
        >
          <MessageSquare size={14} aria-hidden="true" />
          <span>{commentCount > 0 ? `Comment (${commentCount})` : "Comment"}</span>
        </button>

        {!isOwnReview && (
          <button
            type="button"
            onClick={() => onOpenReport(review)}
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-slate-500 transition hover:bg-red-50 hover:text-red-600"
          >
            <Flag size={14} aria-hidden="true" />
            <span>Report</span>
          </button>
        )}
      </footer>
    </article>
  );
}
