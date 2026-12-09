import { useCallback, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import AlbumCard from "@/components/shared/AlbumCard";
import Pagination from "@/components/shared/Pagination";
import {
  AlbumGridSkeleton,
  EmptyState,
  ErrorState,
} from "@/components/shared/States";
import AlbumListItem from "@/features/albums/components/AlbumListItem";
import CatalogFilterBar, {
  FORMAT_OPTIONS,
  type ViewMode,
} from "@/features/albums/components/CatalogFilterBar";
import { useAlbums, useGenres } from "@/features/albums/hooks/useCatalog";
import type { AlbumCategory, AlbumListParams, ArtistCandidate } from "@/types/api";

const PAGE_LIMIT = 24;
const DEFAULT_CATEGORY: AlbumCategory = "all";

const VALID_CATEGORIES = new Set<AlbumCategory>([
  "all",
  "albums_eps",
  "albums",
  "eps",
  "live",
  "compilations",
]);
const VALID_SORTS = new Set<NonNullable<AlbumListParams["sort"]>>([
  "relevance",
  "newest",
  "oldest",
  "rating",
  "title",
]);
const VALID_FORMATS = new Set<string>(FORMAT_OPTIONS);

/** Catalog browsing page with URL-synced search, genre/year/format/type/sort filters, and pagination. */
export default function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [viewMode, setViewMode] = useState<ViewMode>("grid");

  const q = searchParams.get("q") ?? "";
  const genre = searchParams.get("genre") ?? "";
  const yearParam = searchParams.get("year");
  const parsedYear = yearParam ? Number(yearParam) : undefined;
  const year =
    parsedYear &&
    Number.isInteger(parsedYear) &&
    parsedYear >= 1900 &&
    parsedYear <= 2100
      ? parsedYear
      : undefined;

  const formatParam = searchParams.get("format");
  const format = formatParam && VALID_FORMATS.has(formatParam) ? formatParam : "";

  const sortParam = searchParams.get("sort") as AlbumListParams["sort"] | null;
  const sort = sortParam && VALID_SORTS.has(sortParam) ? sortParam : "relevance";

  const categoryParam = searchParams.get("category") as AlbumCategory | null;
  const category =
    categoryParam && VALID_CATEGORIES.has(categoryParam)
      ? categoryParam
      : DEFAULT_CATEGORY;
  const artist = searchParams.get("artist") ?? "";

  const pageParam = Number(searchParams.get("page") ?? "1");
  const page = Number.isInteger(pageParam) && pageParam >= 1 ? pageParam : 1;

  const queryParams = useMemo<AlbumListParams>(
    () => ({
      q: q || undefined,
      genre: genre || undefined,
      year,
      format: format || undefined,
      category,
      artist: artist || undefined,
      sort,
      page,
      limit: PAGE_LIMIT,
    }),
    [q, genre, year, format, category, artist, sort, page]
  );

  const { data, isLoading, isFetching, isError, error, refetch } =
    useAlbums(queryParams);
  const { data: genres = [], isLoading: genresLoading } = useGenres();

  const handleFilterChange = useCallback(
    (patch: Partial<AlbumListParams>) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);

        if ("q" in patch) {
          if (patch.q) next.set("q", patch.q);
          else next.delete("q");
          next.delete("artist");
        }
        if ("category" in patch) {
          if (patch.category && patch.category !== DEFAULT_CATEGORY) {
            next.set("category", patch.category);
          } else {
            next.delete("category");
          }
        }
        if ("genre" in patch) {
          if (patch.genre) next.set("genre", patch.genre);
          else next.delete("genre");
        }
        if ("year" in patch) {
          if (patch.year) next.set("year", String(patch.year));
          else next.delete("year");
        }
        if ("format" in patch) {
          if (patch.format && VALID_FORMATS.has(patch.format)) {
            next.set("format", patch.format);
          } else {
            next.delete("format");
          }
        }
        if ("sort" in patch) {
          if (patch.sort && patch.sort !== "relevance") {
            next.set("sort", patch.sort);
          } else {
            next.delete("sort");
          }
        }

        // Reset ke halaman 1 setiap kali filter atau kata kunci berubah
        next.delete("page");
        return next;
      });
    },
    [setSearchParams]
  );

  const handlePageChange = useCallback(
    (nextPage: number) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        if (nextPage <= 1) next.delete("page");
        else next.set("page", String(nextPage));
        return next;
      });
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [setSearchParams]
  );

  const handleReset = useCallback(() => {
    setSearchParams(new URLSearchParams());
  }, [setSearchParams]);

  const handlePickArtist = useCallback(
    (c: ArtistCandidate, withMbid: boolean) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        next.set("q", c.name);
        if (withMbid) next.set("artist", c.mbid);
        else next.delete("artist");
        next.delete("page");
        return next;
      });
    },
    [setSearchParams]
  );

  const albums = data?.data ?? [];
  const meta = data?.meta;
  const status = meta?.status;
  const providerDown =
    status === "PROVIDER_UNAVAILABLE" || status === "RATE_LIMITED";
  const candidates = meta?.artistCandidates ?? [];
  const suggestion = meta?.suggestion;

  return (
    <div className="space-y-6 pb-6">
      <div className="flex flex-col gap-1.5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-navy-950">
            Catalog
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Browse albums by title, artist, genre, release year, or physical format.
          </p>
        </div>

        {meta && !isLoading && (
          <p className="text-sm text-slate-500">
            Showing{" "}
            <span className="font-semibold text-navy-900">{albums.length}</span>{" "}
            of <span className="font-semibold text-navy-900">{meta.total}</span>{" "}
            albums
            {isFetching ? " • Loading..." : ""}
          </p>
        )}
      </div>

      <CatalogFilterBar
        q={q}
        genre={genre}
        year={year}
        format={format}
        category={category}
        sort={sort}
        viewMode={viewMode}
        genres={genres}
        genresLoading={genresLoading}
        onFilterChange={handleFilterChange}
        onViewModeChange={setViewMode}
        onReset={handleReset}
      />

      {(status === "PARTIAL" ||
        status === "STALE_CACHE" ||
        status === "INVALID_QUERY") &&
        meta?.message && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-800">
            {meta.message}
          </div>
        )}

      {suggestion && !meta?.artist && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm text-blue-900">
          Did you mean{" "}
          <button
            type="button"
            onClick={() => handlePickArtist(suggestion, false)}
            className="font-semibold underline underline-offset-2 hover:text-brand"
          >
            {suggestion.name}
          </button>
          ?
        </div>
      )}

      {candidates.length > 1 && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-600">
          <span>
            Showing{" "}
            <span className="font-medium text-navy-900">{meta?.artist?.name}</span>.
            Other artists with a similar name:
          </span>
          {candidates
            .filter((c) => c.mbid !== meta?.artist?.mbid)
            .map((c) => (
              <button
                key={c.mbid}
                type="button"
                onClick={() => handlePickArtist(c, true)}
                className="rounded-full border border-slate-200 px-2.5 py-0.5 text-xs font-medium text-navy-900 transition hover:border-brand hover:text-brand"
              >
                {c.name}
                {c.disambiguation ? ` (${c.disambiguation})` : ""}
              </button>
            ))}
        </div>
      )}

      {isLoading ? (
        <AlbumGridSkeleton count={8} />
      ) : isError ? (
        <ErrorState
          message={
            error instanceof Error ? error.message : "Failed to load album catalog."
          }
          onRetry={() => void refetch()}
        />
      ) : albums.length === 0 && providerDown ? (
        <ErrorState
          message={meta?.message ?? "Music catalog is currently unavailable."}
          onRetry={() => void refetch()}
        />
      ) : albums.length === 0 ? (
        <EmptyState
          title="No albums found"
          description={
            meta?.message ??
            "Try adjusting your search query or resetting active filters."
          }
        />
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {albums.map((album) => (
            <AlbumCard key={album.id} album={album} />
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {albums.map((album) => (
            <AlbumListItem key={album.id} album={album} />
          ))}
        </div>
      )}

      {meta && (
        <Pagination
          page={meta.page}
          totalPages={meta.totalPages}
          onPageChange={handlePageChange}
        />
      )}
    </div>
  );
}