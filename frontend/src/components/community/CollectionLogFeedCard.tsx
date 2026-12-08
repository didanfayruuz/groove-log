import { Link } from "react-router-dom";
import AlbumCover from "@/components/shared/AlbumCover";
import UserAvatar from "@/components/shared/UserAvatar";
import type { CommunityFeedItem } from "@/types/api";

type CollectionFeedEntry = Extract<CommunityFeedItem, { type: "collection_log" }>;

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

export default function CollectionLogFeedCard({
  item,
}: {
  item: CollectionFeedEntry;
}) {
  const actorName = item.actor.displayName || item.actor.username;
  const albumArtists =
    item.album?.artists.map((a) => a.name).join(", ") || "Unknown Artist";

  const release = item.collection.release;
  const subParts = release
    ? [albumArtists, release.format, release.country].filter(Boolean)
    : [albumArtists, item.album?.releaseYear].filter(Boolean);

  return (
    <article className="space-y-3 rounded-xl border border-gray-300 bg-white p-4 shadow-sm">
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
            <span className="text-slate-600">logged to collection</span>
          </p>
          <p className="text-xs text-slate-600">
            {formatRelativeTime(item.activityAt)}
          </p>
        </div>

        <span className="shrink-0 rounded-full border border-gray-300 bg-page px-2.5 py-0.5 text-[11px] font-semibold capitalize text-navy-900">
          {item.collection.status}
        </span>
      </div>

      {item.album && (
        <Link
          to={`/albums/${item.album.id}`}
          className="group flex items-center gap-3 rounded-lg border border-gray-200 bg-page p-3 transition hover:border-brand"
        >
          <div className="h-16 w-16 shrink-0 overflow-hidden rounded-md bg-gray-100">
            <AlbumCover
              album={item.album}
              iconSize={22}
              className="h-full w-full object-cover"
            />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <h3 className="truncate text-sm font-bold text-navy-900 group-hover:text-brand">
              {item.album.title}
            </h3>
            <p className="truncate text-xs text-slate-600">
              {subParts.join(" • ")}
            </p>
          </div>
        </Link>
      )}
    </article>
  );
}