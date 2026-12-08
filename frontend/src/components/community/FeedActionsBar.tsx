import { MessageSquare, ThumbsUp } from "lucide-react";

interface FeedActionsBarProps {
  likeCount: number;
  commentCount: number;
  likedByMe: boolean;
  likePending?: boolean;
  showReport: boolean;
  onLike: () => void;
  onComment: () => void;
  onReport: () => void;
}

export default function FeedActionsBar({
  likeCount,
  commentCount,
  likedByMe,
  likePending = false,
  showReport,
  onLike,
  onComment,
  onReport,
}: FeedActionsBarProps) {
  return (
    <div className="flex items-center justify-between border-t border-gray-200 pt-2.5 text-xs text-slate-600">
      <div className="flex items-center gap-4">
        <button
          type="button"
          disabled={likePending}
          onClick={onLike}
          className={`inline-flex items-center gap-1.5 transition hover:text-brand disabled:opacity-50 ${
            likedByMe ? "font-semibold text-brand" : ""
          }`}
        >
          <ThumbsUp size={14} className={likedByMe ? "fill-brand" : ""} />
          <span>{likeCount} Likes</span>
        </button>

        <button
          type="button"
          onClick={onComment}
          className="inline-flex items-center gap-1.5 transition hover:text-brand"
        >
          <MessageSquare size={14} />
          <span>{commentCount} Comments</span>
        </button>
      </div>

      {showReport && (
        <button
          type="button"
          onClick={onReport}
          className="transition hover:text-red-600"
        >
          Report
        </button>
      )}
    </div>
  );
}