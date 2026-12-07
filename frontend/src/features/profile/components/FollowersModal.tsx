import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { X } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { ApiError, communityApi } from "@/services/api";
import UserAvatar from "@/components/shared/UserAvatar";
import Pagination from "@/components/shared/Pagination";
import { EmptyState, ErrorState } from "@/components/shared/States";

interface FollowersModalProps {
  open: boolean;
  onClose: () => void;
  username: string;
  mode: "followers" | "following";
}

export default function FollowersModal({
  open,
  onClose,
  username,
  mode,
}: FollowersModalProps) {
  const { user: currentUser } = useAuth();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [username, mode, open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["follow-list", username, mode, page],
    queryFn: () =>
      mode === "followers"
        ? communityApi.followers(username, { page, limit: 15 })
        : communityApi.following(username, { page, limit: 15 }),
    enabled: open && Boolean(username),
  });

  const followMutation = useMutation({
    mutationFn: ({ targetUsername, isFollowing }: { targetUsername: string; isFollowing: boolean }) =>
      isFollowing
        ? communityApi.unfollow(targetUsername)
        : communityApi.follow(targetUsername),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["follow-list", username] });
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      queryClient.invalidateQueries({ queryKey: ["home"] });
      queryClient.invalidateQueries({ queryKey: ["community-feed"] });
      queryClient.invalidateQueries({ queryKey: ["top-curators"] });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Gagal memperbarui status follow.");
    },
  });

  if (!open) return null;

  const items = data?.data ?? [];
  const totalPages = data?.meta.totalPages ?? 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={mode === "followers" ? "Followers" : "Following"}
    >
      <div
        className="flex max-h-[82vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
          <h2 className="text-base font-bold text-navy-950">
            {mode === "followers" ? "Followers" : "Following"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-slate-400 transition hover:bg-gray-100 hover:text-navy-900"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-3">
          {isLoading ? (
            <div className="space-y-3 py-4">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 animate-pulse rounded-full bg-gray-200" />
                    <div className="space-y-1.5">
                      <div className="h-3.5 w-28 animate-pulse rounded bg-gray-200" />
                      <div className="h-3 w-20 animate-pulse rounded bg-gray-100" />
                    </div>
                  </div>
                  <div className="h-8 w-20 animate-pulse rounded-lg bg-gray-200" />
                </div>
              ))}
            </div>
          ) : isError ? (
            <ErrorState message="Gagal memuat daftar pengguna." onRetry={() => refetch()} />
          ) : items.length === 0 ? (
            <EmptyState
              title={mode === "followers" ? "Belum ada followers" : "Belum mengikuti siapa pun"}
            />
          ) : (
            <ul className="divide-y divide-gray-100">
              {items.map((item) => {
                const isMe = currentUser?.username === item.username;
                return (
                  <li key={item.id} className="flex items-center justify-between gap-3 py-3">
                    <Link
                      to={`/users/${item.username}`}
                      onClick={onClose}
                      className="flex min-w-0 items-center gap-3 group"
                    >
                      <UserAvatar
                        username={item.username}
                        displayName={item.displayName}
                        avatarUrl={item.avatarUrl}
                        size="md"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-navy-950 group-hover:text-brand">
                          {item.displayName?.trim() || item.username}
                        </p>
                        <p className="truncate text-xs text-slate-500">@{item.username}</p>
                      </div>
                    </Link>

                    {currentUser && !isMe && (
                      <button
                        type="button"
                        disabled={followMutation.isPending}
                        onClick={() =>
                          followMutation.mutate({
                            targetUsername: item.username,
                            isFollowing: item.isFollowing,
                          })
                        }
                        className={`shrink-0 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition disabled:opacity-60 ${
                          item.isFollowing
                            ? "border border-gray-300 bg-white text-navy-900 hover:bg-gray-50"
                            : "bg-brand text-white hover:bg-brand-dark"
                        }`}
                      >
                        {item.isFollowing ? "Following" : "Follow"}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          {totalPages > 1 && (
            <div className="pb-2">
              <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}