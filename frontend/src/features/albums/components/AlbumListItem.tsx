import { Link } from "react-router-dom";
import { Star } from "lucide-react";
import AlbumCover from "@/components/shared/AlbumCover";
import AlbumTypeBadge from "@/components/shared/AlbumTypeBadge";
import type { Album } from "@/types/api";

/** Horizontal album row used when CatalogPage is in list view mode. */
export default function AlbumListItem({ album }: { album: Album }) {
  const artistNames =
    album.artists.map((a) => a.name).join(", ") || "Unknown Artist";

  return (
    <Link
      to={`/albums/${album.id}`}
      className="group flex items-center gap-4 rounded-xl border border-gray-200 bg-white p-3 transition hover:border-brand hover:shadow-sm"
    >
      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-gray-100">
        <AlbumCover album={album} iconSize={24} className="h-full w-full object-cover" />
      </div>

      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-center gap-2">
          <h3 className="truncate font-semibold text-navy-900 group-hover:text-brand">
            {album.title}
          </h3>
          <AlbumTypeBadge album={album} />
        </div>
        <p className="truncate text-sm text-slate-500">
          {artistNames}
          {album.releaseYear ? ` • ${album.releaseYear}` : ""}
        </p>
        {album.genres.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {album.genres.slice(0, 3).map((g) => (
              <span
                key={g}
                className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-slate-600"
              >
                {g}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-1 text-sm font-medium text-gold">
        <Star size={15} className="fill-gold" />
        <span>
          {album.averageRating != null
            ? album.averageRating.toFixed(1)
            : "—"}
        </span>
        <span className="font-normal text-slate-400">({album.reviewCount})</span>
      </div>
    </Link>
  );
}