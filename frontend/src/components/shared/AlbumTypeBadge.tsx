import type { Album } from "@/types/api";

/** Label tipe: secondary type didahulukan (Live, Compilation, ...), lalu primary (Album, EP). */
function albumTypeLabel(album: Pick<Album, "primaryType" | "secondaryTypes">) {
  if (album.secondaryTypes && album.secondaryTypes.length > 0) return album.secondaryTypes[0];
  return album.primaryType ?? null;
}

export default function AlbumTypeBadge({
  album,
}: {
  album: Pick<Album, "primaryType" | "secondaryTypes">;
}) {
  const label = albumTypeLabel(album);
  if (!label) return null;
  const highlight = label === "EP";
  return (
    <span
      className={`inline-block shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${
        highlight ? "bg-brand/10 text-brand" : "bg-gray-100 text-slate-600"
      }`}
    >
      {label}
    </span>
  );
}