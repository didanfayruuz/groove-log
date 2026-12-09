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

const FORMAT_CASE_MAP: Record<string, string> = {
  cd: "CD",
  lp: "LP",
  ep: "EP",
  vinyl: "Vinyl",
  cassette: "Cassette",
  tape: "Tape",
  digital: "Digital",
};

function normalizeFormatName(raw: string): string {
  const key = raw.trim().toLowerCase();
  if (FORMAT_CASE_MAP[key]) return FORMAT_CASE_MAP[key];
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

function formatBadgeLabel(formats?: string[]): string | null {
  if (!formats || formats.length === 0) return null;
  const formatted = formats.map(normalizeFormatName);
  if (formatted.length <= 2) return formatted.join(" · ");
  return `${formatted.slice(0, 2).join(" · ")} +${formatted.length - 2}`;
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
      className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition hover:border-brand"
    >
      <div className="aspect-square bg-slate-100">
        <AlbumCover
          album={album}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
        />
      </div>

      <div className="flex flex-1 flex-col space-y-1.5 p-3.5">
        <h3 className="truncate text-[15px] font-bold text-navy-950 group-hover:text-brand">
          {album.title}
        </h3>

        <div className="flex items-center gap-2">
          <p className="min-w-0 flex-1 truncate text-xs text-slate-500">
            {artistNames}
            {album.releaseYear ? ` · ${album.releaseYear}` : ""}
          </p>
          {!hideTypeBadge && <AlbumTypeBadge album={album} />}
        </div>

        <div
          className={`mt-auto flex items-center justify-between gap-2 pt-2 ${
            onQuickAdd ? "border-t border-slate-100" : ""
          }`}
        >
          <div className="flex min-w-0 items-center gap-1 text-xs">
            <Star size={14} className="shrink-0 fill-gold text-gold" />
            {album.averageRating != null ? (
              <span className="font-bold text-navy-950">
                {album.averageRating.toFixed(1)}
              </span>
            ) : (
              <span className="truncate font-medium text-slate-400">
                No ratings yet
              </span>
            )}
            {!onQuickAdd && album.averageRating != null && (
              <span className="shrink-0 text-slate-400">
                ({album.reviewCount})
              </span>
            )}
          </div>

          {onQuickAdd ? (
            <button
              type="button"
              onClick={handleAddClick}
              aria-label={`Add ${album.title} to collection`}
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-500 transition hover:bg-page hover:text-brand"
            >
              <Plus size={16} />
            </button>
          ) : (
            formatText && (
              <span className="shrink-0 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                {formatText}
              </span>
            )
          )}
        </div>
      </div>
    </Link>
  );
}