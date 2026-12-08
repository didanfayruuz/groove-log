import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Star, Trash2, X } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import UserAvatar from "@/components/shared/UserAvatar";
import { formatRelativeTime } from "@/components/reviews/ReviewCard";
import { useAuth } from "@/context/AuthContext";
import { ApiError, communityApi } from "@/services/api";
import type { Review } from "@/types/api";

interface ReviewCommentsModalProps {
  review: Review | null;
  albumId?: string;
  onClose: () => void;
  onRequireAuth?: (actionLabel: string) => void;
}

const MAX_COMMENT_LENGTH = 500;

export default function ReviewCommentsModal({
  review,
  albumId,
  onClose,
  onRequireAuth,
}: ReviewCommentsModalProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [body, setBody] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!review) return;
    setBody("");
    setFormError(null);
  }, [review]);

  useEffect(() => {
    if (!review) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [review, onClose]);

  const commentsQuery = useQuery({
    queryKey: ["review-comments", review?.id],
    queryFn: () => communityApi.listComments(review!.id, { page: 1, limit: 50 }),
    enabled: Boolean(review?.id),
  });

  const invalidateRelated = () => {
    queryClient.invalidateQueries({ queryKey: ["review-comments", review?.id] });
    if (albumId) {
      queryClient.invalidateQueries({ queryKey: ["album-reviews", albumId] });
    }
    queryClient.invalidateQueries({ queryKey: ["community-feed"] });
  };

  const createMutation = useMutation({
    mutationFn: (text: string) => communityApi.createComment(review!.id, text),
    onSuccess: () => {
      setBody("");
      setFormError(null);
      invalidateRelated();
      toast.success("Comment posted.");
    },
    onError: (err) => {
      setFormError(err instanceof ApiError ? err.message : "Failed to post comment.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (commentId: string) => communityApi.deleteComment(commentId),
    onSuccess: () => {
      invalidateRelated();
      toast.success("Comment removed.");
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Failed to delete comment.");
    },
  });

  if (!review) return null;

  const reviewAuthor = review.author ?? review.user;
  const authorName = reviewAuthor?.displayName || reviewAuthor?.username || "Member";
  const comments = commentsQuery.data?.data ?? [];
  const totalComments = commentsQuery.data?.meta.total ?? review.commentCount ?? comments.length;
  const isStaff = user?.role === "admin" || user?.role === "moderator";

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      onClose();
      onRequireAuth?.("comment on this review");
      return;
    }

    const trimmed = body.trim();
    if (!trimmed) {
      setFormError("Comment cannot be empty.");
      return;
    }
    if (trimmed.length > MAX_COMMENT_LENGTH) {
      setFormError(`Comment must be ${MAX_COMMENT_LENGTH} characters or less.`);
      return;
    }

    setFormError(null);
    createMutation.mutate(trimmed);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="comments-modal-title"
    >
      <div
        className="flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
          <h2 id="comments-modal-title" className="text-base font-bold text-navy-950">
            Comments ({totalComments})
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close comments modal"
            className="rounded-lg p-1 text-slate-400 transition hover:bg-gray-100 hover:text-navy-900"
          >
            <X size={18} />
          </button>
        </header>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {/* Ringkasan Review */}
          <aside className="rounded-xl border border-gray-200 bg-gray-50 p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-navy-950">
              <span>{authorName}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-0.5 text-amber-600">
                <Star size={12} className="fill-amber-400 text-amber-400" aria-hidden="true" />
                {review.rating.toFixed(1)}
              </span>
              <span aria-hidden="true">·</span>
              <time dateTime={review.createdAt} className="font-normal text-slate-500">
                {formatRelativeTime(review.createdAt)}
              </time>
            </div>
            {review.body && (
              <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-slate-600">
                {review.body}
              </p>
            )}
          </aside>

          {/* Daftar Komentar */}
          {commentsQuery.isLoading ? (
            <p className="py-6 text-center text-sm text-slate-500">Loading comments...</p>
          ) : commentsQuery.isError ? (
            <p role="alert" className="py-6 text-center text-sm text-red-600">
              Failed to load comments.
            </p>
          ) : comments.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              No comments yet. Start the conversation!
            </p>
          ) : (
            <ol className="space-y-3">
              {comments.map((comment) => {
                const canDelete = user?.id === comment.author.id || isStaff;
                const commenterName = comment.author.displayName || comment.author.username;

                return (
                  <li
                    key={comment.id}
                    className="flex items-start gap-3 rounded-lg border border-gray-100 p-2.5"
                  >
                    <Link
                      to={`/users/${encodeURIComponent(comment.author.username)}`}
                      onClick={onClose}
                      className="shrink-0"
                    >
                      <UserAvatar
                        username={comment.author.username}
                        displayName={comment.author.displayName}
                        avatarUrl={comment.author.avatarUrl}
                        size="sm"
                      />
                    </Link>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2 text-xs">
                          <Link
                            to={`/users/${encodeURIComponent(comment.author.username)}`}
                            onClick={onClose}
                            className="truncate font-semibold text-navy-950 hover:text-brand"
                          >
                            {commenterName}
                          </Link>
                          <time dateTime={comment.createdAt} className="shrink-0 text-slate-400">
                            {formatRelativeTime(comment.createdAt)}
                          </time>
                        </div>

                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => deleteMutation.mutate(comment.id)}
                            disabled={deleteMutation.isPending}
                            aria-label={`Delete comment by ${commenterName}`}
                            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-slate-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                          >
                            <Trash2 size={12} aria-hidden="true" />
                            <span>{isStaff && user?.id !== comment.author.id ? "Hide" : "Delete"}</span>
                          </button>
                        )}
                      </div>

                      <p className="mt-1 whitespace-pre-line text-sm text-slate-700">
                        {comment.body}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </div>

        <footer className="border-t border-gray-200 bg-gray-50 px-5 py-3.5">
          <form onSubmit={handleSubmit} className="space-y-2">
            {formError && (
              <p role="alert" className="text-xs font-medium text-red-600">
                {formError}
              </p>
            )}
            <div className="flex items-center gap-2">
              <label htmlFor="review-comment-input" className="sr-only">
                Write a comment
              </label>
              <input
                id="review-comment-input"
                type="text"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                maxLength={MAX_COMMENT_LENGTH}
                placeholder={user ? "Write a comment..." : "Log in to write a comment..."}
                className="h-10 flex-1 rounded-lg border border-gray-300 bg-white px-3 text-sm text-navy-950 placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              />
              <button
                type="submit"
                disabled={createMutation.isPending}
                className="h-10 shrink-0 rounded-lg bg-brand px-4 text-sm font-semibold text-white transition hover:bg-brand-dark disabled:opacity-60"
              >
                {createMutation.isPending ? "Posting..." : "Post"}
              </button>
            </div>
            <p className="text-right text-[11px] text-slate-400">
              {body.length} / {MAX_COMMENT_LENGTH}
            </p>
          </form>
        </footer>
      </div>
    </div>
  );
}
