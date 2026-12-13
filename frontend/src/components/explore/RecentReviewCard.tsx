
import { Link } from "react-router-dom";
import AlbumCover from "@/components/shared/AlbumCover";
import StarRating from "@/components/shared/StarRating";
import UserAvatar from "@/components/shared/UserAvatar";
import FeedActionsBar from "@/components/community/FeedActionsBar";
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

type ReviewWithExtras = HomeReviewItem & {
  likeCount?: number;
  commentCount?: number;
  likedByMe?: boolean;
  author: HomeReviewItem["author"] & {
    id?: string;
    location?: string | null;
  };
};

interface RecentReviewCardProps {
  review: ReviewWithExtras;
  currentUserId?: string;
  likePending?: boolean;
  onLike: (review: ReviewWithExtras) => void;
  onComment: (review: ReviewWithExtras) => void;
  onReport: (review: ReviewWithExtras) => void;
}

export default function RecentReviewCard({
  review,
  currentUserId,
  likePending = false,
  onLike,
  onComment,
  onReport,
}: RecentReviewCardProps) {
  const authorLabel = review.author.displayName || review.author.username;
  const albumArtists =
    review.album?.artists.map((a) => a.name).join(", ") || "Unknown Artist";

  const isOwn = Boolean(
    currentUserId && review.author.id === currentUserId
  );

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

      {/* Footer Likes, Comments & Report */}
      <div className="mt-auto">
        <FeedActionsBar
          likeCount={review.likeCount ?? 0}
          commentCount={review.commentCount ?? 0}
          likedByMe={review.likedByMe ?? false}
          likePending={likePending}
          showReport={!isOwn}
          onLike={() => onLike(review)}
          onComment={() => onComment(review)}
          onReport={() => onReport(review)}
        />
      </div>
    </article>
  );
}