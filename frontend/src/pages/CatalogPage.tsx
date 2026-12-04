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
  type ViewMode,
} from "@/features/albums/components/CatalogFilterBar";
import { useAlbums, useGenres } from "@/features/albums/hooks/useCatalog";
import type { AlbumListParams } from "@/types/api";

const PAGE_LIMIT = 24;
const VALID_SORTS = new Set<NonNullable<AlbumListParams["sort"]>>([
  "relevance",
  "newest",
  "oldest",
  "rating",
  "title",
]);

/** Catalog browsing page with URL-synced search, genre/year/sort filters, and pagination. */
export default function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [viewMode, setViewMode] = useState<ViewMode>("grid");

  const q = searchParams.get("q") ?? "";
  const genre = searchParams.get("genre") ?? "";
  const yearParam = searchParams.get("year");
  const parsedYear = yearParam ? Number(yearParam) : undefined;
  const year =
    parsedYear && Number.isInteger(parsedYear) && parsedYear >= 1900 && parsedYear <= 2100
      ? parsedYear
      : undefined;

  const sortParam = searchParams.get("sort") as AlbumListParams["sort"] | null;
  const sort = sortParam && VALID_SORTS.has(sortParam) ? sortParam : "relevance";

  const pageParam = Number(searchParams.get("page") ?? "1");
  const page = Number.isInteger(pageParam) && pageParam >= 1 ? pageParam : 1;

  const queryParams = useMemo<AlbumListParams>(
    () => ({
      q: q || undefined,
      genre: genre || undefined,
      year,
      sort,
      page,
      limit: PAGE_LIMIT,
    }),
    [q, genre, year, sort, page]
  );

  const {
    data,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useAlbums(queryParams);
  const { data: genres = [], isLoading: genresLoading } = useGenres();

  const handleFilterChange = useCallback(
    (patch: Partial<AlbumListParams>) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);

        if ("q" in patch) {
          if (patch.q) next.set("q", patch.q);
          else next.delete("q");
        }
        if ("genre" in patch) {
          if (patch.genre) next.set("genre", patch.genre);
          else next.delete("genre");
        }
        if ("year" in patch) {
          if (patch.year) next.set("year", String(patch.year));
          else next.delete("year");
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

  const albums = data?.data ?? [];
  const meta = data?.meta;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-900">
            Music Catalog
          </h1>
          <p className="text-sm text-slate-500">
            Telusuri koleksi album berdasarkan judul, artis, genre, atau tahun rilis.
          </p>
        </div>

        {meta && !isLoading && (
          <p className="text-sm text-slate-500">
            Menampilkan <span className="font-medium text-navy-900">{albums.length}</span> dari{" "}
            <span className="font-medium text-navy-900">{meta.total}</span> album
            {isFetching ? " • Memuat..." : ""}
          </p>
        )}
      </div>

      <CatalogFilterBar
        q={q}
        genre={genre}
        year={year}
        sort={sort}
        viewMode={viewMode}
        genres={genres}
        genresLoading={genresLoading}
        onFilterChange={handleFilterChange}
        onViewModeChange={setViewMode}
        onReset={handleReset}
      />

      {meta?.external === "unavailable" && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-800">
          Sinkronisasi MusicBrainz sedang tidak tersedia. Menampilkan hasil dari katalog lokal.
        </div>
      )}

      {isLoading ? (
        <AlbumGridSkeleton count={8} />
      ) : isError ? (
        <ErrorState
          message={error instanceof Error ? error.message : "Gagal memuat katalog album."}
          onRetry={() => void refetch()}
        />
      ) : albums.length === 0 ? (
        <EmptyState
          title="Album tidak ditemukan"
          description="Coba ubah kata kunci pencarian atau reset filter yang aktif."
        />
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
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
