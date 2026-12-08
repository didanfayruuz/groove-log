import { Link } from "react-router-dom";
import UserAvatar from "@/components/shared/UserAvatar";
import type { TopCuratorItem } from "@/types/api";

interface CuratorRowProps {
  curator: TopCuratorItem;
  isOwn: boolean;
  isPending: boolean;
  onToggleFollow: (curator: TopCuratorItem) => void;
}

export default function CuratorRow({
  curator,
  isOwn,
  isPending,
  onToggleFollow,
}: CuratorRowProps) {
  const name = curator.displayName || curator.username;

  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-2.5">
        <Link to={`/users/${curator.username}`}>
          <UserAvatar
            username={curator.username}
            displayName={curator.displayName}
            avatarUrl={curator.avatarUrl}
            size="sm"
          />
        </Link>
        <div className="min-w-0">
          <Link
            to={`/users/${curator.username}`}
            title={`${curator.stats.reviewCount} reviews • ${curator.stats.likesReceived} likes`}
            className="block truncate text-sm font-bold text-navy-900 hover:text-brand"
          >
            {name}
          </Link>
          <p className="text-xs text-slate-600">
            {curator.stats.followerCount} followers
          </p>
        </div>
      </div>

      {!isOwn && (
        <button
          type="button"
          disabled={isPending}
          onClick={() => onToggleFollow(curator)}
          className={`shrink-0 rounded-md px-3 py-1 text-xs font-semibold transition disabled:opacity-50 ${
            curator.isFollowing
              ? "border border-gray-300 bg-white text-slate-600 hover:bg-page hover:text-navy-900"
              : "text-brand hover:bg-emerald-50"
          }`}
        >
          {curator.isFollowing ? "Following" : "Follow"}
        </button>
      )}
    </div>
  );
}