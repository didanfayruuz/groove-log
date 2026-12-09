import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowRightLeft, Minus } from "lucide-react";
import { toast } from "sonner";
import { ApiError, libraryApi } from "@/services/api";
import type { WishlistItem } from "@/types/api";
import AlbumCover from "@/components/shared/AlbumCover";
import StarRating from "@/components/shared/StarRating";

interface WishlistItemCardProps {
  item: WishlistItem;
}

export default function WishlistItemCard({ item }: WishlistItemCardProps) {
  const queryClient = useQueryClient();
  const [confirmRemove, setConfirmRemove] = useState(false);

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ["my-wishlist"] });
    queryClient.invalidateQueries({ queryKey: ["my-collection"] });
    queryClient.invalidateQueries({ queryKey: ["profile"] });
    queryClient.invalidateQueries({
      queryKey: ["album-library", item.album.id],
    });
  };

  const moveMutation = useMutation({
    mutationFn: async () => {
      await libraryApi.addCollection({
        albumId: item.album.id,
        status: "owned",
      });
      await libraryApi.removeWishlist(item.id);
    },
    onSuccess: () => {
      invalidateAll();
      toast.success(`"${item.album.title}" moved to Collection (Owned)!`);
    },
    onError: (err) => {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Failed to move album to Collection."
      );
    },
  });

  const removeMutation = useMutation({
    mutationFn: () => libraryApi.removeWishlist(item.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-wishlist"] });
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      queryClient.invalidateQueries({
        queryKey: ["album-library", item.album.id],
      });
      toast.success(`"${item.album.title}" removed from Wishlist.`);
    },
    onError: (err) => {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Failed to remove wishlist item."
      );
    },
  });

  const artistNames =
    item.album.artists.map((a) => a.name).join(", ") || "Unknown Artist";

  return (
    <article className="group flex h-full gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-slate-300">
      {/* Cover Album */}
      <Link
        to={`/albums/${item.album.id}`}
        className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-slate-100"
      >
        <AlbumCover
          album={item.album}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          iconSize={28}
        />
      </Link>

      {/* Info & Aksi */}
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
        <div className="space-y-0.5">
          <div className="flex items-start justify-between gap-2">
            <Link
              to={`/albums/${item.album.id}`}
              className="truncate text-sm font-bold text-navy-950 transition hover:text-brand"
            >
              {item.album.title}
            </Link>
            <span className="shrink-0 text-xs font-medium text-slate-400">
              Wishlist
            </span>
          </div>

          <p className="truncate text-xs text-slate-600">
            {artistNames}
            {item.album.releaseYear ? ` • ${item.album.releaseYear}` : ""}
          </p>

          <div className="flex items-center gap-1.5 pt-1">
            {item.album.averageRating != null ? (
              <>
                <StarRating value={item.album.averageRating} size={13} />
                <span className="text-xs font-semibold text-navy-900">
                  {item.album.averageRating.toFixed(1)}
                </span>
              </>
            ) : (
              <span className="text-xs text-slate-400">No ratings yet</span>
            )}
          </div>
        </div>

        {/* Baris Bawah: Move to Collection + Remove */}
        <div className="flex items-center justify-between gap-2 pt-1">
          {confirmRemove ? (
            <div className="flex w-full items-center justify-end gap-1.5">
              <button
                type="button"
                disabled={removeMutation.isPending}
                onClick={() => removeMutation.mutate()}
                className="rounded-md bg-red-600 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
              >
                {removeMutation.isPending ? "Removing..." : "Confirm"}
              </button>
              <button
                type="button"
                onClick={() => setConfirmRemove(false)}
                className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 transition hover:bg-slate-50"
              >
                Cancel
              </button>
            </div>
          ) : (
            <>
              <button
                type="button"
                disabled={moveMutation.isPending || removeMutation.isPending}
                onClick={() => moveMutation.mutate()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-brand/10 px-2.5 py-1 text-xs font-semibold text-brand transition hover:bg-brand hover:text-white disabled:opacity-60"
              >
                <ArrowRightLeft size={12} />
                {moveMutation.isPending ? "Moving..." : "Move to Collection"}
              </button>

              <button
                type="button"
                disabled={moveMutation.isPending}
                onClick={() => setConfirmRemove(true)}
                aria-label={`Remove ${item.album.title} from wishlist`}
                title="Remove from wishlist"
                className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-[1.5px] border-navy-900 text-navy-900 transition hover:border-red-600 hover:bg-red-50 hover:text-red-600 disabled:opacity-60"
              >
                <Minus size={11} strokeWidth={2.5} />
              </button>
            </>
          )}
        </div>
      </div>
    </article>
  );
}