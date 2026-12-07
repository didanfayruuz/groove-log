import { useEffect, useState } from "react";
import { LayoutGrid, List, Search, X } from "lucide-react";
import type { AlbumCategory, AlbumListParams, Genre } from "@/types/api";

export type ViewMode = "grid" | "list";

export const FORMAT_OPTIONS = ["Vinyl", "CD", "Cassette", "Digital"] as const;

interface CatalogFilterBarProps {
  q: string;
  genre: string;
  year?: number;
  format: string;
  category: AlbumCategory;
  sort: NonNullable<AlbumListParams["sort"]>;
  viewMode: ViewMode;
  genres: Genre[];
  genresLoading?: boolean;
  onFilterChange: (patch: Partial<AlbumListParams>) => void;
  onViewModeChange: (mode: ViewMode) => void;
  onReset: () => void;
}

const CURRENT_YEAR = new Date().getFullYear();
const YEAR_OPTIONS = Array.from(
  { length: CURRENT_YEAR - 1949 },
  (_, i) => CURRENT_YEAR - i
);

const CATEGORY_OPTIONS: { value: AlbumCategory; label: string }[] = [
  { value: "albums_eps", label: "Albums & EPs" },
  { value: "albums", label: "Studio Albums" },
  { value: "eps", label: "EPs" },
  { value: "live", label: "Live" },
  { value: "compilations", label: "Compilations" },
  { value: "all", label: "All Types" },
];

const SORT_OPTIONS: { value: NonNullable<AlbumListParams["sort"]>; label: string }[] = [
  { value: "relevance", label: "Sort: Relevance" },
  { value: "newest", label: "Sort: Newest" },
  { value: "oldest", label: "Sort: Oldest" },
  { value: "rating", label: "Sort: Highest Rated" },
  { value: "title", label: "Sort: Title (A–Z)" },
];

/** Filter bar for /catalog with debounced search, genre/year/format/sort dropdowns, and grid/list toggle. */
export default function CatalogFilterBar({
  q,
  genre,
  year,
  format,
  category,
  sort,
  viewMode,
  genres,
  genresLoading = false,
  onFilterChange,
  onViewModeChange,
  onReset,
}: CatalogFilterBarProps) {
  const [searchInput, setSearchInput] = useState(q);
  const [prevQ, setPrevQ] = useState(q);

  if (prevQ !== q) {
    setPrevQ(q);
    setSearchInput(q);
  }

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === q) return;
    // Debounce ~400ms; abaikan kata 1 huruf agar tidak memicu request berlebihan
    if (trimmed.length === 1) return;

    const timer = window.setTimeout(() => {
      onFilterChange({ q: trimmed || undefined });
    }, 400);

    return () => window.clearTimeout(timer);
  }, [searchInput, q, onFilterChange]);

  const hasActiveFilter = Boolean(
    q || genre || year || format || sort !== "relevance" || category !== "albums_eps"
  );

  const selectClass =
    "h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm text-navy-900 outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20";

  return (
    <div className="space-y-3 rounded-xl border border-gray-300 bg-white p-3 shadow-sm">
      {/* Toolbar Utama sesuai Component Kit */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-600"
          />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search albums or artists..."
            aria-label="Search albums or artists"
            className="h-10 w-full rounded-lg border border-gray-300 bg-white pl-9 pr-8 text-sm text-navy-900 placeholder:text-slate-600 outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => {
                setSearchInput("");
                onFilterChange({ q: undefined });
              }}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-600 hover:text-navy-900"
            >
              <X size={15} />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={genre}
            onChange={(e) => onFilterChange({ genre: e.target.value || undefined })}
            aria-label="Filter by genre"
            disabled={genresLoading}
            className={selectClass}
          >
            <option value="">All Genres</option>
            {genres.map((g) => (
              <option key={g.id} value={g.name.toLowerCase()}>
                {g.name}
              </option>
            ))}
          </select>

          <select
            value={year ? String(year) : ""}
            onChange={(e) =>
              onFilterChange({
                year: e.target.value ? Number(e.target.value) : undefined,
              })
            }
            aria-label="Filter by release year"
            className={selectClass}
          >
            <option value="">All Years</option>
            {YEAR_OPTIONS.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>

          <select
            value={format}
            onChange={(e) => onFilterChange({ format: e.target.value || undefined })}
            aria-label="Filter by format"
            className={selectClass}
          >
            <option value="">All Formats</option>
            {FORMAT_OPTIONS.map((fmt) => (
              <option key={fmt} value={fmt}>
                {fmt}
              </option>
            ))}
          </select>

          <select
            value={sort}
            onChange={(e) =>
              onFilterChange({
                sort: e.target.value as AlbumListParams["sort"],
              })
            }
            aria-label="Sort albums"
            className={selectClass}
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex h-10 items-center gap-1 rounded-lg border border-gray-300 bg-white px-3 text-sm font-medium text-slate-600 transition hover:bg-page hover:text-navy-900"
            >
              <X size={14} />
              Reset
            </button>
          )}

          <div className="ml-auto flex h-10 items-center rounded-lg border border-gray-300 bg-page p-0.5 lg:ml-0">
            <button
              type="button"
              onClick={() => onViewModeChange("grid")}
              aria-label="Grid view"
              aria-pressed={viewMode === "grid"}
              className={`flex h-full items-center justify-center rounded-md px-2.5 transition ${
                viewMode === "grid"
                  ? "bg-white text-brand shadow-sm"
                  : "text-slate-600 hover:text-navy-900"
              }`}
            >
              <LayoutGrid size={16} />
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange("list")}
              aria-label="List view"
              aria-pressed={viewMode === "list"}
              className={`flex h-full items-center justify-center rounded-md px-2.5 transition ${
                viewMode === "list"
                  ? "bg-white text-brand shadow-sm"
                  : "text-slate-600 hover:text-navy-900"
              }`}
            >
              <List size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Baris sekunder: filter release type */}
      <div className="flex flex-wrap items-center gap-2 border-t border-gray-200 pt-2.5">
        <span className="text-xs font-medium text-slate-600">Release Type:</span>
        <select
          value={category}
          onChange={(e) => onFilterChange({ category: e.target.value as AlbumCategory })}
          aria-label="Filter by album type"
          className="h-8 rounded-md border border-gray-300 bg-white px-2.5 text-xs font-medium text-navy-900 outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20"
        >
          {CATEGORY_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}