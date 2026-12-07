import type { MouseEvent } from "react";
import { Link } from "react-router-dom";
import { Plus, Star } from "lucide-react";
import AlbumCover from "@/components/shared/AlbumCover";
import AlbumTypeBadge from "@/components/shared/AlbumTypeBadge";
import type { Album } from "@/types/api";

interface AlbumCardProps {
  album: Album;
  onQuickAdd?: (album: Album) => void;
  hideTypeBadge?: boolean;
}

function formatBadgeLabel(formats?: string[]): string | null {
  if (!formats || formats.length === 0) return null;
  if (formats.length <= 2) return formats.join(" · ");
  return `${formats.slice(0, 2).join(" · ")} +${formats.length - 2}`;
}

export default function AlbumCard({
  album,
  onQuickAdd,
  hideTypeBadge = false,
}: AlbumCardProps) {
  const artistNames =
    album.artists.map((a) => a.name).join(", ") || "Unknown Artist";
  const formatText = onQuickAdd ? null : formatBadgeLabel(album.formats);

  const handleAddClick = (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    onQuickAdd?.(album);
  };

  return (
    <Link
      to={`/albums/${album.id}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-gray-300 bg-white shadow-sm transition hover:border-brand"
    >
      <div className="aspect-square bg-gray-100">
        <AlbumCover
          album={album}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
        />
      </div>

      <div className="flex flex-1 flex-col space-y-1.5 p-3">
        <h3 className="truncate font-bold text-navy-900 group-hover:text-brand">
          {album.title}
        </h3>

        <div className="flex items-center gap-2">
          <p className="min-w-0 flex-1 truncate text-sm text-slate-600">
            {artistNames}
            {album.releaseYear ? ` • ${album.releaseYear}` : ""}
          </p>
          {!hideTypeBadge && <AlbumTypeBadge album={album} />}
        </div>

        <div
          className={`mt-auto flex items-center justify-between gap-2 pt-1 ${
            onQuickAdd ? "mt-2 border-t border-gray-200 pt-2" : ""
          }`}
        >
          <div className="flex min-w-0 items-center gap-1 text-sm font-medium text-gold">
            <Star size={14} className="shrink-0 fill-gold text-gold" />
            <span className="truncate">
              {album.averageRating != null
                ? album.averageRating.toFixed(1)
                : "No ratings yet"}
            </span>
            {!onQuickAdd && (
              <span className="shrink-0 font-normal text-slate-600">
                ({album.reviewCount})
              </span>
            )}
          </div>

          {onQuickAdd ? (
            <button
              type="button"
              onClick={handleAddClick}
              aria-label={`Add ${album.title} to collection`}
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-600 transition hover:bg-page hover:text-brand"
            >
              <Plus size={16} />
            </button>
          ) : (
            formatText && (
              <span className="shrink-0 rounded border border-gray-300 bg-page px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                {formatText}
              </span>
            )
          )}
        </div>
      </div>
    </Link>
  );
}