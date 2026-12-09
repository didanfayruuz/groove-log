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
  const sourcesKey = sources.join("|");

  const [errorState, setErrorState] = useState({ key: sourcesKey, count: 0 });
  const failed = errorState.key === sourcesKey ? errorState.count : 0;
  const src = sources[failed];

  if (!src) {
    return (
      <div className="flex h-full w-full items-center justify-center text-slate-400">
        <Disc3 size={iconSize} aria-label="Cover unavailable" />
      </div>
    );
  }

  return (
    <img
      key={src}
      src={src}
      alt={album.title}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() =>
        setErrorState((prev) => ({
          key: sourcesKey,
          count: prev.key === sourcesKey ? prev.count + 1 : 1,
        }))
      }
      className={className}
    />
  );
}