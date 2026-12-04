import { useState } from "react";
import { Link } from "react-router-dom";
import { Disc3, Star } from "lucide-react";
import type { Album } from "@/types/api";

export default function AlbumCard({ album }: { album: Album }) {
  const [imgError, setImgError] = useState(false);

  return (
    <Link
      to={`/albums/${album.id}`}
      className="group block overflow-hidden rounded-lg border border-navy-800 bg-navy-900 transition hover:border-brand"
    >
      <div className="aspect-square bg-navy-800">
        {album.coverUrl && !imgError ? (
          <img
            src={album.coverUrl}
            alt={album.title}
            loading="lazy"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-slate-600">
            <Disc3 size={48} />
          </div>
        )}
      </div>
      <div className="space-y-1 p-3">
        <h3 className="truncate font-semibold group-hover:text-brand">{album.title}</h3>
        <p className="truncate text-sm text-slate-400">
          {album.artist}
          {album.year ? ` • ${album.year}` : ""}
        </p>
        <div className="flex items-center gap-1 text-sm text-gold">
          <Star size={14} className="fill-gold" />
          {album.averageRating ? album.averageRating.toFixed(1) : "Belum ada rating"}
          <span className="text-slate-500">({album.reviewCount})</span>
        </div>
      </div>
    </Link>
  );
}