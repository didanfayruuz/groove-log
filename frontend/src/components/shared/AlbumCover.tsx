import { useState } from "react";
import { Disc3 } from "lucide-react";
import type { Album } from "@/types/api";

/**
 * Cover album dengan urutan: cover utama (Cover Art Archive) -> cadangan (TheAudioDB)
 * -> placeholder lokal. Cover yang gagal dimuat TIDAK pernah menyembunyikan album.
 */
export default function AlbumCover({
  album,
  className = "",
  iconSize = 48,
}: {
  album: Pick<Album, "title" | "coverUrl" | "fallbackCoverUrl">;
  className?: string;
  iconSize?: number;
}) {
  const sources = [album.coverUrl, album.fallbackCoverUrl].filter(
    (u): u is string => Boolean(u)
  );
  // Berapa sumber yang sudah gagal. Reset otomatis lewat `key` di pemanggil bila album berganti.
  const [failed, setFailed] = useState(0);
  const src = sources[failed];

  if (!src) {
    return (
      <div className="flex h-full w-full items-center justify-center text-slate-400">
        <Disc3 size={iconSize} aria-label="Cover tidak tersedia" />
      </div>
    );
  }

  return (
    <img
      key={src}
      src={src}
      alt={album.title}
      loading="lazy"
      onError={() => setFailed((n) => n + 1)}
      className={className}
    />
  );
}