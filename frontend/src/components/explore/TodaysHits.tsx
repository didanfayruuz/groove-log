import { Link } from "react-router-dom";
import AlbumCover from "@/components/shared/AlbumCover";
import StarRating from "@/components/shared/StarRating";
import { EmptyState } from "@/components/shared/States";
import type { Album } from "@/types/api";

export default function TodaysHits({ albums }: { albums: Album[] }) {
  if (albums.length === 0) {
    return (
      <div className="rounded-xl border border-gray-300 bg-white shadow-sm">
        <EmptyState
          title="No hits available yet"
          description="Albums will appear here once catalog activity grows."
        />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {albums.slice(0, 2).map((album) => {
        const artistNames =
          album.artists.map((a) => a.name).join(", ") || "Unknown Artist";

        return (
          <Link
            key={album.id}
            to={`/albums/${album.id}`}
            className="group flex gap-4 rounded-xl border border-gray-300 bg-white p-4 shadow-sm transition hover:border-brand"
          >
            <div className="h-28 w-28 shrink-0 overflow-hidden rounded-lg bg-gray-100">
              <AlbumCover
                album={album}
                className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
              />
            </div>

            <div className="flex min-w-0 flex-1 flex-col justify-center space-y-1.5">
              <div className="flex items-center gap-2">
                <StarRating value={album.averageRating ?? 0} size={15} />
                <span className="text-sm font-semibold text-gold">
                  {album.averageRating != null
                    ? album.averageRating.toFixed(1)
                    : "—"}
                </span>
                <span className="text-xs text-slate-600">
                  ({album.reviewCount})
                </span>
              </div>

              <h3 className="truncate text-base font-bold text-navy-900 group-hover:text-brand">
                {album.title}
              </h3>

              <p className="truncate text-sm text-slate-600">
                {artistNames}
                {album.releaseYear ? ` • ${album.releaseYear}` : ""}
              </p>
            </div>
          </Link>
        );
      })}
    </div>
  );
}