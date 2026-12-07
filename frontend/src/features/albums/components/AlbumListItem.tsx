import { Link } from "react-router-dom";
import { Star } from "lucide-react";
import AlbumCover from "@/components/shared/AlbumCover";
import AlbumTypeBadge from "@/components/shared/AlbumTypeBadge";
import type { Album } from "@/types/api";

function formatBadgeLabel(formats?: string[]): string | null {
  if (!formats || formats.length === 0) return null;
  if (formats.length <= 2) return formats.join(" · ");
  return `${formats.slice(0, 2).join(" · ")} +${formats.length - 2}`;
}

/** Horizontal album row used when CatalogPage is in list view mode. */
export default function AlbumListItem({ album }: { album: Album }) {
  const artistNames =
    album.artists.map((a) => a.name).join(", ") || "Unknown Artist";
  const formatText = formatBadgeLabel(album.formats);

  return (
    <Link
      to={`/albums/${album.id}`}
      className="group flex items-center gap-4 rounded-xl border border-gray-300 bg-white p-3 shadow-sm transition hover:border-brand"
    >
      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-gray-100">
        <AlbumCover
          album={album}
          iconSize={24}
          className="h-full w-full object-cover"
        />
      </div>

      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-center gap-2">
          <h3 className="truncate font-bold text-navy-900 group-hover:text-brand">
            {album.title}
          </h3>
          <AlbumTypeBadge album={album} />
        </div>
        <p className="truncate text-sm text-slate-600">
          {artistNames}
          {album.releaseYear ? ` • ${album.releaseYear}` : ""}
        </p>
        {album.genres.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {album.genres.slice(0, 3).map((g) => (
              <span
                key={g}
                className="rounded-full bg-page px-2 py-0.5 text-xs text-slate-600"
              >
                {g}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="flex shrink-0 flex-col items-end gap-1">
        <div className="flex items-center gap-1 text-sm font-medium text-gold">
          <Star size={15} className="fill-gold text-gold" />
          <span>
            {album.averageRating != null
              ? album.averageRating.toFixed(1)
              : "No ratings yet"}
          </span>
          <span className="font-normal text-slate-600">
            ({album.reviewCount})
          </span>
        </div>

        {formatText && (
          <span className="rounded border border-gray-300 bg-page px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
            {formatText}
          </span>
        )}
      </div>
    </Link>
  );
}