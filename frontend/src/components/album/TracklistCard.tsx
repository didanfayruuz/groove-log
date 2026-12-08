import type { AlbumDetail } from "@/types/api";

function formatDuration(lengthMs: number | null): string {
  if (!lengthMs || lengthMs <= 0) return "—";
  const totalSec = Math.floor(lengthMs / 1000);
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${min}:${sec.toString().padStart(2, "0")}`;
}

export default function TracklistCard({ album }: { album: AlbumDetail }) {
  const media = album.tracklist?.media ?? [];
  const unavailable =
    !album.tracklist ||
    album.enrichment?.status === "unavailable" ||
    media.length === 0;

  return (
    <section className="rounded-xl border border-gray-300 bg-white p-5 shadow-sm">
      <h2 className="mb-4 text-lg font-bold text-navy-900">Tracklist</h2>

      {unavailable ? (
        <p className="py-4 text-sm text-slate-600">
          Tracklist is not available yet.
        </p>
      ) : (
        <div className="space-y-5">
          {media.map((disc) => (
            <div key={disc.position} className="space-y-2">
              {media.length > 1 && (
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Disc {disc.position}
                  {disc.format ? ` · ${disc.format}` : ""}
                  {disc.title ? ` — ${disc.title}` : ""}
                </h3>
              )}
              <ul className="divide-y divide-gray-200">
                {disc.tracks.map((track) => (
                  <li
                    key={`${disc.position}-${track.position}`}
                    className="flex items-center justify-between gap-3 py-2 text-sm"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="w-6 shrink-0 text-right text-xs text-slate-600">
                        {track.number ?? track.position}
                      </span>
                      <span className="truncate font-medium text-navy-900">
                        {track.title}
                      </span>
                    </div>
                    <span className="shrink-0 text-xs tabular-nums text-slate-600">
                      {formatDuration(track.lengthMs)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}