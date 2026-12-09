import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Minus, Pencil } from "lucide-react";
import { toast } from "sonner";
import { ApiError, libraryApi } from "@/services/api";
import type { CollectionItem } from "@/types/api";
import AlbumCover from "@/components/shared/AlbumCover";
import StarRating from "@/components/shared/StarRating";

interface CollectionItemCardProps {
  item: CollectionItem;
  onEdit: (item: CollectionItem) => void;
}

export default function CollectionItemCard({
  item,
  onEdit,
}: CollectionItemCardProps) {
  const queryClient = useQueryClient();
  const [confirmRemove, setConfirmRemove] = useState(false);

  const removeMutation = useMutation({
    mutationFn: () => libraryApi.removeCollection(item.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-collection"] });
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      queryClient.invalidateQueries({
        queryKey: ["album-library", item.album.id],
      });
      toast.success(`"${item.album.title}" removed from Collection.`);
    },
    onError: (err) => {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Failed to remove collection item."
      );
    },
  });

  const artistNames =
    item.album.artists.map((a) => a.name).join(", ") || "Unknown Artist";

  const releaseYear =
    item.release?.year ??
    (item.release?.date ? Number(item.release.date.slice(0, 4)) : null);

  const releaseMeta = [item.release?.country, releaseYear]
    .filter(Boolean)
    .join(" ");

  const releaseLabel = item.release
    ? [item.release.format, releaseMeta].filter(Boolean).join(" • ")
    : "Album-level entry";

  const statusLabel = item.status === "owned" ? "Owned" : "Listened";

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
          {/* Baris 1: Judul Album + Status */}
          <div className="flex items-start justify-between gap-2">
            <Link
              to={`/albums/${item.album.id}`}
              className="truncate text-sm font-bold text-navy-950 transition hover:text-brand"
            >
              {item.album.title}
            </Link>
            <span className="shrink-0 text-xs font-medium text-slate-500">
              {statusLabel}
            </span>
          </div>

          {/* Baris 2: Artis • Tahun */}
          <p className="truncate text-xs text-slate-600">
            {artistNames}
            {item.album.releaseYear ? ` • ${item.album.releaseYear}` : ""}
          </p>

          {/* Baris 3: Edisi Rilis atau Album-level entry */}
          <p className="truncate pt-0.5 text-xs text-slate-500">
            {releaseLabel}
          </p>

          {/* Catatan Pribadi (opsional, ringkas 1 baris) */}
          {item.note && (
            <p
              title={item.note}
              className="truncate pt-0.5 text-[11px] italic text-slate-400"
            >
              &ldquo;{item.note}&rdquo;
            </p>
          )}
        </div>

        {/* Baris Bawah: Rating Bintang + Aksi Edit & Remove */}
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
              <div className="flex min-w-0 items-center gap-1.5">
                {item.myRating != null ? (
                  <>
                    <StarRating value={item.myRating} size={14} />
                    <span className="text-xs font-semibold text-navy-900">
                      {item.myRating.toFixed(1)}
                    </span>
                  </>
                ) : (
                  <span className="text-xs text-slate-400">Not rated</span>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onEdit(item)}
                  aria-label={`Edit ${item.album.title}`}
                  title="Edit entry"
                  className="inline-flex h-6 w-6 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-navy-900"
                >
                  <Pencil size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmRemove(true)}
                  aria-label={`Remove ${item.album.title} from collection`}
                  title="Remove from collection"
                  className="inline-flex h-5 w-5 items-center justify-center rounded-full border-[1.5px] border-navy-900 text-navy-900 transition hover:border-red-600 hover:bg-red-50 hover:text-red-600"
                >
                  <Minus size={11} strokeWidth={2.5} />
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </article>
  );
}