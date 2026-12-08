import { Disc3 } from "lucide-react";
import type { AlbumTracklist } from "@/types/api";

function formatDuration(lengthMs: number | null): string {
  if (!lengthMs || lengthMs <= 0) return "—";
  const totalSec = Math.round(lengthMs / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

interface TracklistSectionProps {
  tracklist?: AlbumTracklist | null;
  enrichmentStatus?: string;
}

export default function TracklistSection({
  tracklist,
  enrichmentStatus,
}: TracklistSectionProps) {
  const hasMedia = Boolean(tracklist && tracklist.media.length > 0);

  return (
    <section
      aria-labelledby="tracklist-heading"
      className="rounded-2xl border border-gray-200 bg-white p-5"
    >
      <header className="flex items-center justify-between gap-2">
        <h2 id="tracklist-heading" className="text-base font-bold text-navy-950">
          Tracklist
        </h2>
        {tracklist?.releaseTitle && (
          <span className="truncate text-xs text-slate-400">{tracklist.releaseTitle}</span>
        )}
      </header>

      {!hasMedia ? (
        <div className="mt-4 flex flex-col items-center gap-2 rounded-xl border border-dashed border-gray-200 py-8 text-center">
          <Disc3 size={28} className="text-slate-300" aria-hidden="true" />
          <p className="text-sm font-medium text-slate-600">Tracklist not available yet</p>
          <p className="max-w-xs text-xs text-slate-400">
            {enrichmentStatus === "unavailable"
              ? "External metadata provider is temporarily unavailable for this release."
              : "Track details have not been enriched for this release."}
          </p>
        </div>
      ) : (
        <div className="mt-4 space-y-5">
          {tracklist!.media.map((medium) => (
            <div key={medium.position}>
              {tracklist!.media.length > 1 && (
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Disc {medium.position}
                  {medium.format ? ` · ${medium.format}` : ""}
                  {medium.title ? ` — ${medium.title}` : ""}
                </h3>
              )}
              <ol className="divide-y divide-gray-100">
                {medium.tracks.map((track) => (
                  <li
                    key={`${medium.position}-${track.position}-${track.title}`}
                    className="flex items-center justify-between gap-4 py-2.5 text-sm"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="w-6 shrink-0 text-right text-xs font-medium text-slate-400 tabular-nums">
                        {track.number ?? track.position}
                      </span>
                      <span className="truncate font-medium text-navy-950">{track.title}</span>
                    </div>
                    <time className="shrink-0 text-xs text-slate-500 tabular-nums">
                      {formatDuration(track.lengthMs)}
                    </time>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
