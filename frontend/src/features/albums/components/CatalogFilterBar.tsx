import { useEffect, useState, type SelectHTMLAttributes } from "react";
import { ChevronDown, LayoutGrid, List, Search, X } from "lucide-react";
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
  { value: "all", label: "All Types" },
  { value: "albums_eps", label: "Albums & EPs" },
  { value: "albums", label: "Studio Albums" },
  { value: "eps", label: "EPs" },
  { value: "live", label: "Live" },
  { value: "compilations", label: "Compilations" },
];

const SORT_OPTIONS: {
  value: NonNullable<AlbumListParams["sort"]>;
  label: string;
}[] = [
  { value: "relevance", label: "Sort: Relevance" },
  { value: "newest", label: "Sort: Newest" },
  { value: "oldest", label: "Sort: Oldest" },
  { value: "rating", label: "Sort: Highest Rated" },
  { value: "title", label: "Sort: Title (A–Z)" },
];

function FilterSelect({
  className = "",
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select
        {...props}
        className={`h-10 cursor-pointer appearance-none rounded-lg border border-slate-200 bg-white pl-3.5 pr-9 text-sm font-medium text-navy-900 outline-none transition hover:border-slate-300 focus:border-brand focus:ring-2 focus:ring-brand/20 disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
      >
        {children}
      </select>
      <ChevronDown
        size={15}
        aria-hidden="true"
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
      />
    </div>
  );
}

/** Single-row filter toolbar for /catalog matching Figma layout. */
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
    q || genre || year || format || sort !== "relevance" || category !== "all"
  );

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-xs">
      <div className="flex flex-col gap-2.5 xl:flex-row xl:items-center">
        {/* Search Input */}
        <div className="relative flex-1 xl:min-w-60">
          <Search
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search albums or artists..."
            aria-label="Search albums or artists"
            className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-10 pr-9 text-sm text-navy-900 placeholder:text-slate-400 outline-none transition hover:border-slate-300 focus:border-brand focus:ring-2 focus:ring-brand/20"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => {
                setSearchInput("");
                onFilterChange({ q: undefined });
              }}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-navy-900"
            >
              <X size={15} />
            </button>
          )}
        </div>

        {/* Dropdown Filters + View Toggle */}
        <div className="flex flex-wrap items-center gap-2.5">
          <FilterSelect
            value={genre}
            onChange={(e) => onFilterChange({ genre: e.target.value || undefined })}
            aria-label="Filter by genre"
            disabled={genresLoading}
            className="min-w-32.5"
          >
            <option value="">All Genres</option>
            {genres.map((g) => (
              <option key={g.id} value={g.name.toLowerCase()}>
                {g.name}
              </option>
            ))}
          </FilterSelect>

          <FilterSelect
            value={year ? String(year) : ""}
            onChange={(e) =>
              onFilterChange({
                year: e.target.value ? Number(e.target.value) : undefined,
              })
            }
            aria-label="Filter by release year"
            className="min-w-29.5"
          >
            <option value="">All Years</option>
            {YEAR_OPTIONS.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </FilterSelect>

          <FilterSelect
            value={format}
            onChange={(e) =>
              onFilterChange({ format: e.target.value || undefined })
            }
            aria-label="Filter by format"
            className="min-w-32.5"
          >
            <option value="">All Formats</option>
            {FORMAT_OPTIONS.map((fmt) => (
              <option key={fmt} value={fmt}>
                {fmt}
              </option>
            ))}
          </FilterSelect>

          <FilterSelect
            value={category}
            onChange={(e) =>
              onFilterChange({ category: e.target.value as AlbumCategory })
            }
            aria-label="Filter by release type"
            className="min-w-32.5"
          >
            {CATEGORY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </FilterSelect>

          <FilterSelect
            value={sort}
            onChange={(e) =>
              onFilterChange({
                sort: e.target.value as AlbumListParams["sort"],
              })
            }
            aria-label="Sort albums"
            className="min-w-39.5"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </FilterSelect>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex h-10 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-600 transition hover:bg-page hover:text-navy-900"
            >
              <X size={14} />
              Reset
            </button>
          )}

          <div className="ml-auto flex h-10 items-center rounded-lg border border-slate-200 bg-page p-0.5 xl:ml-0">
            <button
              type="button"
              onClick={() => onViewModeChange("grid")}
              aria-label="Grid view"
              aria-pressed={viewMode === "grid"}
              className={`flex h-full items-center justify-center rounded-md px-2.5 transition ${
                viewMode === "grid"
                  ? "bg-white text-navy-950 shadow-xs"
                  : "text-slate-500 hover:text-navy-900"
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
                  ? "bg-white text-navy-950 shadow-xs"
                  : "text-slate-500 hover:text-navy-900"
              }`}
            >
              <List size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}