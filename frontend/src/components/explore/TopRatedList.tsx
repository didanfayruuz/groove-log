import { Link } from "react-router-dom";
import { MoreVertical, Star } from "lucide-react";
import AlbumCover from "@/components/shared/AlbumCover";
import { EmptyState } from "@/components/shared/States";
import type { Album } from "@/types/api";

export default function TopRatedList({ albums }: { albums: Album[] }) {
  if (albums.length === 0) {
    return (
      <div className="rounded-xl border border-gray-300 bg-white shadow-sm">
        <EmptyState
          title="No top rated albums yet"
          description="Rated albums this month will appear here."
        />
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-gray-300 bg-white p-4 shadow-sm">
      <div className="grid grid-cols-1 gap-x-6 gap-y-3 md:grid-cols-3">
        {albums.map((album) => {
          const artistNames =
            album.artists.map((a) => a.name).join(", ") || "Unknown Artist";

          return (
            <Link
              key={album.id}
              to={`/albums/${album.id}`}
              className="group flex items-center gap-3 rounded-lg border-b border-gray-300 bg-white p-2 transition hover:bg-page"
            >
              <div className="h-12 w-12 shrink-0 overflow-hidden rounded-md bg-gray-100">
                <AlbumCover
                  album={album}
                  iconSize={20}
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="min-w-0 flex-1">
                <h3 className="truncate text-sm font-bold text-navy-900 group-hover:text-brand">
                  {album.title}
                </h3>
                <p className="truncate text-xs text-slate-600">
                  {artistNames}
                  {album.releaseYear ? ` • (${album.releaseYear})` : ""}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <div className="flex items-center gap-1 text-sm font-semibold text-gold">
                  <Star size={14} className="fill-gold text-gold" />
                  <span>
                    {album.averageRating != null
                      ? album.averageRating.toFixed(1)
                      : "—"}
                  </span>
                </div>
                <MoreVertical size={15} className="text-slate-400" />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}