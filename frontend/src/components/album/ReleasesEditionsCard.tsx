import { useState } from "react";
import { ChevronDown } from "lucide-react";
import type { Release } from "@/types/api";

interface ReleasesEditionsCardProps {
  releases: Release[];
  selectedReleaseId: string;
  onSelectRelease: (releaseId: string) => void;
}

const INITIAL_VISIBLE_COUNT = 4;

function getReleaseYear(r: Release): string | null {
  const raw = r.releaseDate ?? r.date;
  if (!raw) return null;
  return raw.slice(0, 4);
}

function formatEditionOption(r: Release): string {
  const parts = [
    r.format || "Edition",
    r.countryName || r.country,
    getReleaseYear(r),
  ].filter(Boolean);
  return parts.join(" · ");
}

export default function ReleasesEditionsCard({
  releases,
  selectedReleaseId,
  onSelectRelease,
}: ReleasesEditionsCardProps) {
  const [showAllEditions, setShowAllEditions] = useState(false);

  if (releases.length === 0) {
    return (
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="text-lg font-bold text-navy-900">
          Releases &amp; Editions
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          No edition details available yet.
        </p>
      </section>
    );
  }

  const visibleReleases = showAllEditions
    ? releases
    : (() => {
        const sliced = releases.slice(0, INITIAL_VISIBLE_COUNT);
        if (
          selectedReleaseId &&
          !sliced.some((r) => r.id === selectedReleaseId)
        ) {
          const active = releases.find((r) => r.id === selectedReleaseId);
          if (active) return [active, ...sliced.slice(0, INITIAL_VISIBLE_COUNT - 1)];
        }
        return sliced;
      })();

  const hasMoreEditions = releases.length > INITIAL_VISIBLE_COUNT;

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-bold text-navy-900">
          Releases &amp; Editions
        </h2>
        <span className="text-xs text-slate-500">
          {releases.length} {releases.length === 1 ? "edition" : "editions"} ·
          MusicBrainz
        </span>
      </div>

      <div className="mt-3">
        <label
          htmlFor="viewing-edition"
          className="mb-1.5 block text-xs font-medium text-slate-500"
        >
          Viewing edition
        </label>
        <div className="relative">
          <select
            id="viewing-edition"
            value={selectedReleaseId}
            onChange={(e) => onSelectRelease(e.target.value)}
            className="h-10 w-full cursor-pointer appearance-none rounded-lg border border-slate-200 bg-white pl-3.5 pr-9 text-sm font-medium text-navy-900 outline-none transition hover:border-slate-300 focus:border-brand focus:ring-2 focus:ring-brand/20"
          >
            <option value="">All / Album default</option>
            {releases.map((r) => (
              <option key={r.id} value={r.id}>
                {formatEditionOption(r)}
              </option>
            ))}
          </select>
          <ChevronDown
            size={15}
            aria-hidden="true"
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
        </div>
      </div>

      <div className="mt-4 space-y-2.5">
        {visibleReleases.map((r) => {
          const isViewing = r.id === selectedReleaseId;
          const labelName = r.labels?.[0]?.name || "Informasi belum tersedia";
          const catNo =
            r.labels?.[0]?.catalogNumber || "Informasi belum tersedia";
          const barcode = r.barcode || "Informasi belum tersedia";

          return (
            <button
              key={r.id}
              type="button"
              onClick={() => onSelectRelease(isViewing ? "" : r.id)}
              className={`w-full rounded-lg border p-3 text-left transition ${
                isViewing
                  ? "border-brand bg-emerald-50/40"
                  : "border-slate-200 bg-white hover:border-brand/60"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-navy-900">
                  {formatEditionOption(r)}
                </p>
                {isViewing && (
                  <span className="shrink-0 rounded-full bg-brand px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    Viewing
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Label: {labelName} · Cat. no.: {catNo} · Barcode: {barcode}
              </p>
            </button>
          );
        })}
      </div>

      {hasMoreEditions && (
        <button
          type="button"
          onClick={() => setShowAllEditions((prev) => !prev)}
          className="mt-3 w-full rounded-lg border border-slate-200 bg-slate-50 py-2 text-xs font-semibold text-navy-900 transition hover:border-brand hover:text-brand"
        >
          {showAllEditions
            ? "Show fewer editions"
            : `Show all ${releases.length} editions`}
        </button>
      )}

      <p className="mt-4 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
        Sumber: MusicBrainz (release disimpan per MBID) · Cover: Cover Art
        Archive. Field kosong tidak ditampilkan sebagai data palsu.
      </p>
    </section>
  );
}