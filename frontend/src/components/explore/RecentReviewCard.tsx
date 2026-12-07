import { Link } from "react-router-dom";
import { MessageSquare, ThumbsUp } from "lucide-react";
import AlbumCover from "@/components/shared/AlbumCover";
import StarRating from "@/components/shared/StarRating";
import UserAvatar from "@/components/shared/UserAvatar";
import type { HomeReviewItem } from "@/types/api";

function formatRelativeTime(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(isoDate).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

// Opsional jika backend menambahkan field likeCount/commentCount di HomeReviewItem
type ReviewWithCounts = HomeReviewItem & {
  likeCount?: number;
  commentCount?: number;
};

export default function RecentReviewCard({
  review,
}: {
  review: ReviewWithCounts;
}) {
  const authorLabel = review.author.displayName || review.author.username;
  const albumArtists =
    review.album?.artists.map((a) => a.name).join(", ") || "Unknown Artist";
  const hasCounts =
    typeof review.likeCount === "number" ||
    typeof review.commentCount === "number";

  return (
    <article className="flex flex-col gap-3 rounded-xl border border-gray-300 bg-white p-4 shadow-sm">
      {/* Header Penulis */}
      <div className="flex items-center gap-3">
        <Link to={`/users/${review.author.username}`}>
          <UserAvatar
            username={review.author.username}
            displayName={review.author.displayName}
            avatarUrl={review.author.avatarUrl}
            size="sm"
          />
        </Link>
        <div className="min-w-0 flex-1">
          <Link
            to={`/users/${review.author.username}`}
            className="block truncate text-sm font-bold text-navy-900 hover:text-brand"
          >
            {authorLabel}
          </Link>
          <p className="text-xs text-slate-600">
            Logged {formatRelativeTime(review.createdAt)}
          </p>
        </div>
      </div>

      {/* Kartu Album Mini */}
      {review.album && (
        <Link
          to={`/albums/${review.album.id}`}
          className="group flex items-center gap-3 rounded-lg border border-gray-200 bg-page p-2.5 transition hover:border-brand"
        >
          <div className="h-14 w-14 shrink-0 overflow-hidden rounded-md bg-gray-100">
            <AlbumCover
              album={review.album}
              iconSize={22}
              className="h-full w-full object-cover"
            />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <h4 className="truncate text-sm font-bold text-navy-900 group-hover:text-brand">
              {review.album.title}
            </h4>
            <p className="truncate text-xs text-slate-600">
              {albumArtists}
              {review.album.releaseYear ? ` • ${review.album.releaseYear}` : ""}
            </p>
            <div className="flex items-center gap-1.5">
              <StarRating value={review.rating} size={13} />
              <span className="text-xs font-semibold text-gold">
                {review.rating.toFixed(1)}
              </span>
            </div>
          </div>
        </Link>
      )}

      {/* Kutipan Review */}
      {review.body ? (
        <p className="line-clamp-3 text-sm leading-relaxed text-navy-900">
          &ldquo;{review.body}&rdquo;
        </p>
      ) : (
        <p className="text-sm italic text-slate-600">
          Rated without a written review
        </p>
      )}

      {/* Footer Likes & Comments (hanya tampil jika field tersedia di response) */}
      {hasCounts && (
        <div className="mt-auto flex items-center gap-4 border-t border-gray-200 pt-2.5 text-xs text-slate-600">
          {typeof review.likeCount === "number" && (
            <span className="inline-flex items-center gap-1">
              <ThumbsUp size={13} />
              {review.likeCount} Likes
            </span>
          )}
          {typeof review.commentCount === "number" && (
            <span className="inline-flex items-center gap-1">
              <MessageSquare size={13} />
              {review.commentCount} Comments
            </span>
          )}
        </div>
      )}
    </article>
  );
}