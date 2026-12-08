import { useState } from "react";
import { Loader2, Star, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import UserAvatar from "@/components/shared/UserAvatar";
import { EmptyState, ErrorState } from "@/components/shared/States";
import { useAuth } from "@/context/AuthContext";
import {
  useCreateComment,
  useDeleteComment,
  useReviewComments,
} from "@/hooks/useAlbumDetail";
import type { Review } from "@/types/api";

interface ReviewCommentsModalProps {
  albumId: string;
  review: Review | null;
  onClose: () => void;
  onRequireLogin: () => void;
}

export default function ReviewCommentsModal({
  albumId,
  review,
  onClose,
  onRequireLogin,
}: ReviewCommentsModalProps) {
  const { user } = useAuth();
  const [body, setBody] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const reviewId = review?.id ?? "";
  const { data, isLoading, isError, refetch } = useReviewComments(
    review?.id ?? null
  );
  const createMutation = useCreateComment(albumId, reviewId);
  const deleteMutation = useDeleteComment(albumId, reviewId);

  const comments = data?.data ?? [];
  const totalCount = data?.meta.total ?? review?.commentCount ?? 0;
  const writer = review?.author ?? review?.user;
  const isStaff = user?.role === "admin" || user?.role === "moderator";

  const trimmed = body.trim();
  const tooLong = body.length > 500;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireLogin();
      return;
    }
    if (!trimmed || tooLong) return;
    await createMutation.mutateAsync(trimmed);
    setBody("");
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteId) return;
    await deleteMutation.mutateAsync(confirmDeleteId);
    setConfirmDeleteId(null);
  };

  return (
    <Dialog open={Boolean(review)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-2xl rounded-xl border border-gray-300 bg-white p-6 shadow-sm">
        <DialogHeader className="text-left">
          <DialogTitle className="text-xl font-bold text-navy-900">
            Comments ({totalCount})
          </DialogTitle>
        </DialogHeader>

        {/* Ringkasan Review */}
        {review && (
          <div className="rounded-lg border border-gray-200 bg-page p-3.5 text-sm">
            <div className="flex items-center gap-2 font-semibold text-navy-900">
              <span>{writer?.displayName || writer?.username || "Member"}</span>
              <span className="inline-flex items-center gap-1 text-gold">
                <Star size={13} className="fill-gold" />
                {review.rating.toFixed(1)}
              </span>
            </div>
            <p className="mt-1 text-slate-600">
              {review.body || "Rated without a written review"}
            </p>
          </div>
        )}

        {/* Daftar Komentar */}
        <div className="max-h-80 space-y-3 overflow-y-auto pr-1">
          {isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-16 w-full rounded-lg" />
              <Skeleton className="h-16 w-full rounded-lg" />
            </div>
          ) : isError ? (
            <ErrorState
              message="Failed to load comments."
              onRetry={() => void refetch()}
            />
          ) : comments.length === 0 ? (
            <EmptyState
              title="No comments yet."
              description="Start the conversation below."
            />
          ) : (
            comments.map((c) => {
              const canDelete =
                Boolean(user) && (user?.id === c.author.id || isStaff);

              return (
                <div
                  key={c.id}
                  className="flex gap-3 rounded-lg border border-gray-200 bg-white p-3"
                >
                  <UserAvatar
                    username={c.author.username}
                    displayName={c.author.displayName}
                    avatarUrl={c.author.avatarUrl}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-bold text-navy-900">
                        {c.author.displayName || c.author.username}
                      </p>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(c.id)}
                          aria-label="Delete comment"
                          className="text-slate-400 hover:text-red-600"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-navy-900">{c.body}</p>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Konfirmasi Hapus Sederhana */}
        {confirmDeleteId && (
          <div className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
            <span>Delete this comment permanently?</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="font-medium text-slate-600 hover:text-navy-900"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteMutation.isPending}
                onClick={() => void handleConfirmDelete()}
                className="font-semibold text-red-600 hover:underline"
              >
                {deleteMutation.isPending ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        )}

        {/* Form Tambah Komentar */}
        <form onSubmit={handleSubmit} className="space-y-1.5 border-t border-gray-200 pt-3">
          <div className="flex gap-2">
            <input
              type="text"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write a comment..."
              maxLength={520}
              className="h-10 flex-1 rounded-lg border border-gray-300 bg-white px-3 text-sm text-navy-900 placeholder:text-slate-400 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
            />
            <button
              type="submit"
              disabled={!trimmed || tooLong || createMutation.isPending}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-50"
            >
              {createMutation.isPending && (
                <Loader2 size={14} className="animate-spin" />
              )}
              Post
            </button>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-red-600">
              {tooLong ? "Comment must be 500 characters or fewer." : ""}
            </span>
            <span className={tooLong ? "text-red-600" : "text-slate-600"}>
              {body.length}/500
            </span>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}