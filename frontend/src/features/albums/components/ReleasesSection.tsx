import { useState } from "react";
import type { Release } from "@/types/api";

interface ReleasesSectionProps {
  releases: Release[];
}

function formatReleaseHeading(rel: Release): string {
  const parts = [
    rel.format || rel.formatFamily || "Standard Edition",
    rel.countryName || rel.country || "Worldwide",
    rel.releaseDate || rel.date,
  ].filter(Boolean);
  return parts.join(" · ");
}

export default function ReleasesSection({ releases }: ReleasesSectionProps) {
  const [selectedId, setSelectedId] = useState<string>(releases[0]?.id ?? "");
  const activeId = releases.some((r) => r.id === selectedId) ? selectedId : (releases[0]?.id ?? "");

  return (
    <section
      aria-labelledby="releases-heading"
      className="rounded-2xl border border-gray-200 bg-white p-5"
    >
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <h2 id="releases-heading" className="text-base font-bold text-navy-950">
            Releases &amp; Editions
          </h2>
          <span className="text-xs text-slate-500">
            {releases.length} {releases.length === 1 ? "edition" : "editions"} · MusicBrainz
          </span>
        </div>
      </header>

      {releases.length === 0 ? (
        <p className="mt-4 text-sm text-slate-500">No release editions recorded yet.</p>
      ) : (
        <div className="mt-3 space-y-3">
          <div>
            <label htmlFor="viewing-edition-select" className="sr-only">
              Viewing edition
            </label>
            <select
              id="viewing-edition-select"
              value={activeId}
              onChange={(e) => setSelectedId(e.target.value)}
              className="h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm font-medium text-navy-950 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            >
              {releases.map((rel) => (
                <option key={rel.id} value={rel.id}>
                  Viewing edition: {formatReleaseHeading(rel)}
                </option>
              ))}
            </select>
          </div>

          <ul className="space-y-2.5">
            {releases.map((rel) => {
              const isSelected = rel.id === activeId;
              const primaryLabel = rel.labels?.[0];
              const labelText = primaryLabel?.name ?? "Unavailable";
              const catNo = primaryLabel?.catalogNumber ?? "Unavailable";
              const barcode = rel.barcode ?? "Unavailable";

              return (
                <li key={rel.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(rel.id)}
                    className={`w-full rounded-xl border p-3.5 text-left transition ${
                      isSelected
                        ? "border-brand bg-brand/5"
                        : "border-gray-200 bg-white hover:border-gray-300"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-navy-950">
                        {formatReleaseHeading(rel)}
                      </p>
                      {isSelected && (
                        <span className="shrink-0 rounded-full bg-brand px-2.5 py-0.5 text-[11px] font-semibold text-white">
                          Viewing
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Label: {labelText} · Cat. no.: {catNo} · Barcode: {barcode}
                    </p>
                  </button>
                </li>
              );
            })}
          </ul>

          <p className="pt-1 text-[11px] leading-relaxed text-slate-400">
            Source: MusicBrainz (releases stored per MBID) · Cover: Cover Art Archive. Missing
            fields are shown as unavailable rather than fabricated.
          </p>
        </div>
      )}
    </section>
  );
}
