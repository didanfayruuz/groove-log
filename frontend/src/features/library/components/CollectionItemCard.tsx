import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Disc3, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ApiError, libraryApi } from "@/services/api";
import type { CollectionItem } from "@/types/api";
import AlbumCover from "@/components/shared/AlbumCover";
import StarRating from "@/components/shared/StarRating";

interface CollectionItemCardProps {
  item: CollectionItem;
  onEdit: (item: CollectionItem) => void;
}

export default function CollectionItemCard({ item, onEdit }: CollectionItemCardProps) {
  const queryClient = useQueryClient();
  const [confirmRemove, setConfirmRemove] = useState(false);

  const removeMutation = useMutation({
    mutationFn: () => libraryApi.removeCollection(item.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-collection"] });
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      queryClient.invalidateQueries({ queryKey: ["album-library", item.album.id] });
      toast.success(`"${item.album.title}" dihapus dari Collection.`);
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Gagal menghapus item koleksi.");
    },
  });

  const releaseYear =
    item.release?.year ?? (item.release?.date ? Number(item.release.date.slice(0, 4)) : null);
  const releaseLabel = item.release
    ? [item.release.format, item.release.country, releaseYear].filter(Boolean).join(" • ")
    : null;

  return (
    <article className="flex flex-col justify-between gap-4 rounded-xl border border-gray-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center">
      <div className="flex min-w-0 items-start gap-4">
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

        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`/albums/${item.album.id}`}
              className="truncate text-base font-bold text-navy-950 hover:text-brand"
            >
              {item.album.title}
            </Link>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
                item.status === "owned"
                  ? "bg-emerald-50 text-brand-dark ring-1 ring-emerald-200"
                  : "bg-slate-100 text-slate-700 ring-1 ring-slate-200"
              }`}
            >
              {item.status}
            </span>
          </div>

          <p className="truncate text-sm text-slate-500">
            {item.album.artists.map((a) => a.name).join(", ") || "Unknown Artist"}
            {item.album.releaseYear ? ` • ${item.album.releaseYear}` : ""}
          </p>

          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
            {releaseLabel && (
              <span className="inline-flex items-center gap-1 rounded bg-gray-100 px-2 py-0.5 text-navy-900">
                <Disc3 size={12} />
                {releaseLabel}
              </span>
            )}
            {item.myRating != null && (
              <span className="inline-flex items-center gap-1.5">
                <StarRating value={item.myRating} size={14} />
                <span className="font-medium text-navy-900">{item.myRating.toFixed(1)}</span>
              </span>
            )}
          </div>

          {item.note && (
            <p className="line-clamp-2 text-xs italic text-slate-600">“{item.note}”</p>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
        <button
          type="button"
          onClick={() => onEdit(item)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-navy-900 transition hover:bg-gray-50"
        >
          <Pencil size={13} />
          Edit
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