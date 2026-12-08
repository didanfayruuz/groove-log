import { Link } from "react-router-dom";
import AlbumCover from "@/components/shared/AlbumCover";
import StarRating from "@/components/shared/StarRating";
import UserAvatar from "@/components/shared/UserAvatar";
import FeedActionsBar from "@/components/community/FeedActionsBar";
import type { CommunityFeedItem } from "@/types/api";

type ReviewFeedEntry = Extract<CommunityFeedItem, { type: "review" }>;

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diffMs / 60_000);
  if (min < 1) return "Just now";
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} hours ago`;
  const days = Math.floor(hr / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

interface ReviewFeedCardProps {
  item: ReviewFeedEntry;
  currentUserId?: string;
  likePending?: boolean;
  onLike: (item: ReviewFeedEntry) => void;
  onComment: (item: ReviewFeedEntry) => void;
  onReport: (item: ReviewFeedEntry) => void;
}

export default function ReviewFeedCard({
  item,
  currentUserId,
  likePending = false,
  onLike,
  onComment,
  onReport,
}: ReviewFeedCardProps) {
  const actorName = item.actor.displayName || item.actor.username;
  const albumArtists =
    item.album?.artists.map((a) => a.name).join(", ") || "Unknown Artist";
  const isOwn = Boolean(currentUserId && item.actor.id === currentUserId);

  return (
    <article className="space-y-3 rounded-xl border border-gray-300 bg-white p-4 shadow-sm">
      {/* Header Aktor */}
      <div className="flex items-center gap-3">
        <Link to={`/users/${item.actor.username}`}>
          <UserAvatar
            username={item.actor.username}
            displayName={item.actor.displayName}
            avatarUrl={item.actor.avatarUrl}
            size="sm"
          />
        </Link>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm text-navy-900">
            <Link
              to={`/users/${item.actor.username}`}
              className="font-bold hover:text-brand"
            >
              {actorName}
            </Link>{" "}
            <Link
              to={`/users/${item.actor.username}`}
              className="text-slate-600 hover:text-brand"
            >
              @{item.actor.username}
            </Link>{" "}
            <span className="text-slate-600">reviewed an album</span>
          </p>
          <p className="text-xs text-slate-600">
            {formatRelativeTime(item.activityAt)}
          </p>
        </div>
      </div>

      {/* Blok Album + Kutipan Review */}
      {item.album && (
        <div className="flex gap-3 rounded-lg border border-gray-200 bg-page p-3">
          <Link
            to={`/albums/${item.album.id}`}
            className="h-16 w-16 shrink-0 overflow-hidden rounded-md bg-gray-100"
          >
            <AlbumCover
              album={item.album}
              iconSize={22}
              className="h-full w-full object-cover"
            />
          </Link>

          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <Link
                  to={`/albums/${item.album.id}`}
                  className="block truncate text-sm font-bold text-navy-900 hover:text-brand"
                >
                  {item.album.title}
                </Link>
                <p className="truncate text-xs text-slate-600">
                  {albumArtists}
                  {item.album.releaseYear ? ` • ${item.album.releaseYear}` : ""}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <StarRating value={item.review.rating} size={13} />
                <span className="text-xs font-semibold text-gold">
                  {item.review.rating.toFixed(1)}
                </span>
              </div>
            </div>

            {item.review.body ? (
              <p className="line-clamp-3 text-sm leading-relaxed text-navy-900">
                {item.review.body}
              </p>
            ) : (
              <p className="text-sm italic text-slate-600">
                Rated without a written review
              </p>
            )}
          </div>
        </div>
      )}

      <FeedActionsBar
        likeCount={item.review.likeCount}
        commentCount={item.review.commentCount}
        likedByMe={item.review.likedByMe}
        likePending={likePending}
        showReport={!isOwn}
        onLike={() => onLike(item)}
        onComment={() => onComment(item)}
        onReport={() => onReport(item)}
      />
    </article>
  );
}