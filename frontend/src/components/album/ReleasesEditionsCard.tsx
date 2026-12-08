import type { Release } from "@/types/api";

interface ReleasesEditionsCardProps {
  releases: Release[];
  selectedReleaseId: string;
  onSelectRelease: (releaseId: string) => void;
}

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
  if (releases.length === 0) {
    return (
      <section className="rounded-xl border border-gray-300 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-bold text-navy-900">Releases &amp; Editions</h2>
        <p className="mt-2 text-sm text-slate-600">
          No edition details available yet.
        </p>
      </section>
    );
  }

  return (
    <section className="rounded-xl border border-gray-300 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-bold text-navy-900">Releases &amp; Editions</h2>
        <span className="text-xs text-slate-600">
          {releases.length} {releases.length === 1 ? "edition" : "editions"} · MusicBrainz
        </span>
      </div>

      <div className="mt-3">
        <label
          htmlFor="viewing-edition"
          className="mb-1 block text-xs font-medium text-slate-600"
        >
          Viewing edition
        </label>
        <select
          id="viewing-edition"
          value={selectedReleaseId}
          onChange={(e) => onSelectRelease(e.target.value)}
          className="h-9 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-navy-900 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
        >
          <option value="">All / Album default</option>
          {releases.map((r) => (
            <option key={r.id} value={r.id}>
              {formatEditionOption(r)}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-4 space-y-2.5">
        {releases.map((r) => {
          const isViewing = r.id === selectedReleaseId;
          const labelName = r.labels?.[0]?.name || "Informasi belum tersedia";
          const catNo = r.labels?.[0]?.catalogNumber || "Informasi belum tersedia";
          const barcode = r.barcode || "Informasi belum tersedia";

          return (
            <button
              key={r.id}
              type="button"
              onClick={() => onSelectRelease(isViewing ? "" : r.id)}
              className={`w-full rounded-lg border p-3 text-left transition ${
                isViewing
                  ? "border-brand bg-emerald-50/40"
                  : "border-gray-300 bg-white hover:border-brand/60"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-navy-900">
                  {formatEditionOption(r)}
                </p>
                {isViewing && (
                  <span className="shrink-0 rounded-full bg-brand px-2 py-0.5 text-[11px] font-semibold text-white">
                    Viewing
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-slate-600">
                Label: {labelName} · Cat. no.: {catNo} · Barcode: {barcode}
              </p>
            </button>
          );
        })}
      </div>

      <p className="mt-4 border-t border-gray-200 pt-3 text-[11px] text-slate-600">
        Sumber: MusicBrainz (release disimpan per MBID) · Cover: Cover Art Archive.
        Field kosong tidak ditampilkan sebagai data palsu.
      </p>
    </section>
  );
}