import { useState } from "react";
import { Link } from "react-router-dom";
import { Disc3, Star } from "lucide-react";
import type { Album } from "@/types/api";

export default function AlbumCard({ album }: { album: Album }) {
  const [imgError, setImgError] = useState(false);
  const artistNames =
    album.artists.map((a) => a.name).join(", ") || "Unknown Artist";

  return (
    <Link
      to={`/albums/${album.id}`}
      className="group block overflow-hidden rounded-xl border border-gray-200 bg-white transition hover:border-brand hover:shadow-sm"
    >
      <div className="aspect-square bg-gray-100">
        {album.coverUrl && !imgError ? (
          <img
            src={album.coverUrl}
            alt={album.title}
            loading="lazy"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-slate-400">
            <Disc3 size={48} />
          </div>
        )}
      </div>
      <div className="space-y-1 p-3">
        <h3 className="truncate font-semibold text-navy-900 group-hover:text-brand">
          {album.title}
        </h3>
        <p className="truncate text-sm text-slate-500">
          {artistNames}
          {album.releaseYear ? ` • ${album.releaseYear}` : ""}
        </p>
        <div className="flex items-center gap-1 text-sm font-medium text-gold">
          <Star size={14} className="fill-gold" />
          <span>
            {album.averageRating != null
              ? album.averageRating.toFixed(1)
              : "Belum ada rating"}
          </span>
          <span className="font-normal text-slate-400">({album.reviewCount})</span>
        </div>
      </div>
    </Link>
  );
}