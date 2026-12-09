import { Link } from "react-router-dom";
import { MessageSquare, ThumbsUp } from "lucide-react";
import AlbumCover from "@/components/shared/AlbumCover";
import StarRating from "@/components/shared/StarRating";
import UserAvatar from "@/components/shared/UserAvatar";
import type { HomeReviewItem } from "@/types/api";

function formatRelativeTime(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} ${minutes === 1 ? "min" : "mins"} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} ${days === 1 ? "day" : "days"} ago`;
  return new Date(isoDate).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

// Opsional jika backend menyertakan likeCount, commentCount, atau author.location
type ReviewWithExtras = HomeReviewItem & {
  likeCount?: number;
  commentCount?: number;
  author: HomeReviewItem["author"] & {
    location?: string | null;
  };
};

export default function RecentReviewCard({
  review,
}: {
  review: ReviewWithExtras;
}) {
  const authorLabel = review.author.displayName || review.author.username;
  const albumArtists =
    review.album?.artists.map((a) => a.name).join(", ") || "Unknown Artist";
  const hasCounts =
    typeof review.likeCount === "number" ||
    typeof review.commentCount === "number";

  return (
    <article className="flex h-full flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-slate-300">
      {/* Header Penulis */}
      <div className="flex items-center gap-3">
        <Link to={`/users/${review.author.username}`} className="shrink-0">
          <UserAvatar
            username={review.author.username}
            displayName={review.author.displayName}
            avatarUrl={review.author.avatarUrl}
            size="md"
          />
        </Link>
        <div className="min-w-0 flex-1">
          <Link
            to={`/users/${review.author.username}`}
            className="block truncate text-sm font-bold text-navy-950 hover:text-brand"
          >
            {authorLabel}
          </Link>
          <p className="truncate text-xs text-slate-500">
            Logged {formatRelativeTime(review.createdAt)}
            {review.author.location ? ` • ${review.author.location}` : ""}
          </p>
        </div>
      </div>

      {/* Info Album (menyatu langsung di kartu putih sesuai Figma, tanpa kotak abu-abu dalam) */}
      {review.album && (
        <Link
          to={`/albums/${review.album.id}`}
          className="group flex items-center gap-3.5"
        >
          <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-slate-100">
            <AlbumCover
              album={review.album}
              iconSize={24}
              className="h-full w-full object-cover transition group-hover:scale-105"
            />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <h4 className="truncate text-sm font-bold text-navy-950 group-hover:text-brand">
              {review.album.title}
            </h4>
            <p className="truncate text-xs text-slate-500">
              {albumArtists}
              {review.album.releaseYear ? ` • ${review.album.releaseYear}` : ""}
            </p>
            <div className="flex items-center gap-1.5 pt-0.5">
              <StarRating value={review.rating} size={14} />
              <span className="text-xs font-semibold text-slate-700">
                {review.rating.toFixed(1)}
              </span>
            </div>
          </div>
        </Link>
      )}

      {/* Kutipan Review */}
      {review.body ? (
        <p className="line-clamp-3 text-sm leading-relaxed text-slate-700">
          &ldquo;{review.body}&rdquo;
        </p>
      ) : (
        <p className="text-sm italic text-slate-400">
          Rated without a written review
        </p>
      )}

      {/* Footer Likes & Comments (tampil otomatis jika field tersedia di response) */}
      {hasCounts && (
        <div className="mt-auto flex items-center gap-5 pt-1 text-xs text-slate-500">
          {typeof review.likeCount === "number" && (
            <span className="inline-flex items-center gap-1.5">
              <ThumbsUp size={14} />
              {review.likeCount} {review.likeCount === 1 ? "Like" : "Likes"}
            </span>
          )}
          {typeof review.commentCount === "number" && (
            <span className="inline-flex items-center gap-1.5">
              <MessageSquare size={14} />
              {review.commentCount}{" "}
              {review.commentCount === 1 ? "Comment" : "Comments"}
            </span>
          )}
        </div>
      )}
    </article>
  );
}