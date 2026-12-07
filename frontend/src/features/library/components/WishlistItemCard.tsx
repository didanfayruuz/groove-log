import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowRightLeft, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ApiError, libraryApi } from "@/services/api";
import type { WishlistItem } from "@/types/api";
import AlbumCover from "@/components/shared/AlbumCover";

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
    queryClient.invalidateQueries({ queryKey: ["album-library", item.album.id] });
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
      toast.success(`"${item.album.title}" dipindahkan ke Collection (Owned)!`);
    },
    onError: (err) => {
      toast.error(
        err instanceof ApiError ? err.message : "Gagal memindahkan album ke Collection."
      );
    },
  });

  const removeMutation = useMutation({
    mutationFn: () => libraryApi.removeWishlist(item.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-wishlist"] });
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      queryClient.invalidateQueries({ queryKey: ["album-library", item.album.id] });
      toast.success(`"${item.album.title}" dihapus dari Wishlist.`);
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Gagal menghapus item wishlist.");
    },
  });

  return (
    <article className="flex flex-col justify-between gap-4 rounded-xl border border-gray-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center">
      <div className="flex min-w-0 items-center gap-4">
        <Link
          to={`/albums/${item.album.id}`}
          className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-gray-100"
        >
          <AlbumCover
            album={item.album}
            className="h-full w-full object-cover transition hover:scale-105"
            iconSize={28}
          />
        </Link>

        <div className="min-w-0 space-y-1">
          <Link
            to={`/albums/${item.album.id}`}
            className="block truncate text-base font-bold text-navy-950 hover:text-brand"
          >
            {item.album.title}
          </Link>
          <p className="truncate text-sm text-slate-500">
            {item.album.artists.map((a) => a.name).join(", ") || "Unknown Artist"}
            {item.album.releaseYear ? ` • ${item.album.releaseYear}` : ""}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2 self-end sm:self-center">
        <button
          type="button"
          disabled={moveMutation.isPending || removeMutation.isPending}
          onClick={() => moveMutation.mutate()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-dark disabled:opacity-60"
        >
          <ArrowRightLeft size={13} />
          {moveMutation.isPending ? "Moving..." : "Move to Collection"}
        </button>

        {confirmRemove ? (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={removeMutation.isPending}
              onClick={() => removeMutation.mutate()}
              className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
            >
              {removeMutation.isPending ? "..." : "Confirm"}
            </button>
            <button
              type="button"
              onClick={() => setConfirmRemove(false)}
              className="rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-gray-50"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={moveMutation.isPending}
            onClick={() => setConfirmRemove(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50"
          >
            <Trash2 size={13} />
            Remove
          </button>
        )}
      </div>
    </article>
  );
}