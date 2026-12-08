import { useEffect, useState } from "react";
import { Navigate, useLocation, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { libraryApi } from "@/services/api";
import type { CollectionItem, CollectionStatus } from "@/types/api";
import Pagination from "@/components/shared/Pagination";
import { EmptyState, ErrorState } from "@/components/shared/States";
import CollectionItemCard from "@/features/library/components/CollectionItemCard";
import WishlistItemCard from "@/features/library/components/WishlistItemCard";
import EditCollectionModal from "@/features/library/components/EditCollectionModal";

type LibraryTab = "collection" | "wishlist";
type StatusFilter = "all" | CollectionStatus;
type LibrarySort = "recent" | "title";

export default function LibraryPage() {
  const { user, isLoading: authLoading } = useAuth();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const rawTab = searchParams.get("tab");
  const activeTab: LibraryTab = rawTab === "wishlist" ? "wishlist" : "collection";

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [sort, setSort] = useState<LibrarySort>("recent");
  const [page, setPage] = useState(1);
  const [editingItem, setEditingItem] = useState<CollectionItem | null>(null);

  // Debounce pencarian
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQ(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const handleTabChange = (tab: LibraryTab) => {
    setSearchParams({ tab }, { replace: true });
    setPage(1);
  };

  const collectionQuery = useQuery({
    queryKey: ["my-collection", statusFilter, debouncedQ, sort, page],
    queryFn: () =>
      libraryApi.listCollection({
        status: statusFilter === "all" ? undefined : statusFilter,
        q: debouncedQ || undefined,
        sort,
        page,
        limit: 12,
      }),
    enabled: Boolean(user) && activeTab === "collection",
  });

  const wishlistQuery = useQuery({
    queryKey: ["my-wishlist", debouncedQ, sort, page],
    queryFn: () =>
      libraryApi.listWishlist({
        q: debouncedQ || undefined,
        sort,
        page,
        limit: 12,
      }),
    enabled: Boolean(user) && activeTab === "wishlist",
  });

  if (!authLoading && !user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (authLoading) {
    return (
      <div className="space-y-4">
        <div className="h-24 animate-pulse rounded-2xl bg-white" />
        <div className="h-64 animate-pulse rounded-2xl bg-white" />
      </div>
    );
  }

  const counts = collectionQuery.data?.meta.counts ?? {
    all: 0,
    owned: 0,
    listened: 0,
  };

  return (
    <div className="space-y-6">
      {/* Header & Main Tabs */}
      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-navy-950">My Library</h1>
            <p className="text-sm text-slate-500">
              Kelola koleksi rilisan fisik/digital dan daftar album incaranmu.
            </p>
          </div>

          <div className="inline-flex rounded-xl bg-gray-100 p-1">
            <button
              type="button"
              onClick={() => handleTabChange("collection")}
              className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                activeTab === "collection"
                  ? "bg-navy-950 text-white shadow-xs"
                  : "text-slate-600 hover:text-navy-950"
              }`}
            >
              Collection
            </button>
            <button
              type="button"
              onClick={() => handleTabChange("wishlist")}
              className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                activeTab === "wishlist"
                  ? "bg-navy-950 text-white shadow-xs"
                  : "text-slate-600 hover:text-navy-950"
              }`}
            >
              Wishlist
            </button>
          </div>
        </div>

        {/* Sub-filter Status (khusus tab Collection) */}
        {activeTab === "collection" && (
          <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-gray-100 pt-4">
            {(
              [
                { key: "all", label: "All", count: counts.all },
                { key: "owned", label: "Owned", count: counts.owned },
                { key: "listened", label: "Listened", count: counts.listened },
              ] as const
            ).map((pill) => (
              <button
                key={pill.key}
                type="button"
                onClick={() => {
                  setStatusFilter(pill.key);
                  setPage(1);
                }}
                className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  statusFilter === pill.key
                    ? "bg-brand text-white"
                    : "bg-gray-100 text-slate-600 hover:bg-gray-200 hover:text-navy-950"
                }`}
              >
                <span>{pill.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[11px] ${
                    statusFilter === pill.key ? "bg-white/20 text-white" : "bg-white text-navy-900"
                  }`}
                >
                  {pill.count}
                </span>
              </button>
            ))}
          </div>
        )}

        {/* Search & Sort Toolbar */}
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Cari judul album atau artis..."
              className="h-10 w-full rounded-lg border border-gray-200 bg-white pr-3.5 pl-10 text-sm text-navy-900 placeholder:text-slate-400 outline-none focus:border-brand"
            />
          </div>

          <select
            aria-label="Sort library items"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value as LibrarySort);
              setPage(1);
            }}
            className="h-10 rounded-lg border border-gray-200 bg-white px-3 text-sm font-medium text-navy-900 outline-none focus:border-brand"
          >
            <option value="recent">Sort: Recently Added</option>
            <option value="title">Sort: Title (A–Z)</option>
          </select>
        </div>
      </section>

      {/* Tab Content */}
      {activeTab === "collection" ? (
        <section className="space-y-3">
          {collectionQuery.isLoading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-28 animate-pulse rounded-xl border border-gray-200 bg-white" />
            ))
          ) : collectionQuery.isError ? (
            <ErrorState
              message="Gagal memuat koleksi."
              onRetry={() => collectionQuery.refetch()}
            />
          ) : (collectionQuery.data?.data.length ?? 0) === 0 ? (
          <div className="rounded-2xl border border-gray-200 bg-white">
            <EmptyState
              icon={null}
              title={debouncedQ ? "No matching albums in collection" : "Your collection is empty"}
              description={
                debouncedQ
                  ? "Try a different search keyword or status filter."
                  : "Add albums you own or have listened to. You can record the exact edition — format, country, and label — or just the album."
              }
              actionLabel={debouncedQ ? undefined : "Explore catalog"}
              actionTo={debouncedQ ? undefined : "/catalog"}
              secondaryActionLabel={debouncedQ ? undefined : "Switch to Wishlist"}
              onSecondaryAction={debouncedQ ? undefined : () => handleTabChange("wishlist")}
            />
          </div>
          ) : (
            <>
              <div className="space-y-3">
                {collectionQuery.data!.data.map((item) => (
                  <CollectionItemCard key={item.id} item={item} onEdit={setEditingItem} />
                ))}
              </div>

              <Pagination
                page={page}
                totalPages={collectionQuery.data!.meta.totalPages}
                onPageChange={setPage}
              />
            </>
          )}
        </section>
      ) : (
        <section className="space-y-3">
          {wishlistQuery.isLoading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-28 animate-pulse rounded-xl border border-gray-200 bg-white" />
            ))
          ) : wishlistQuery.isError ? (
            <ErrorState
              message="Gagal memuat wishlist."
              onRetry={() => wishlistQuery.refetch()}
            />
          ) : (wishlistQuery.data?.data.length ?? 0) === 0 ? (
          <div className="rounded-2xl border border-gray-200 bg-white">
            <EmptyState
              icon={null}
              title={debouncedQ ? "No matching albums in collection" : "Your collection is empty"}
              description={
                debouncedQ
                  ? "Try a different search keyword or status filter."
                  : "Add albums you own or have listened to. You can record the exact edition — format, country, and label — or just the album."
              }
              actionLabel={debouncedQ ? undefined : "Explore catalog"}
              actionTo={debouncedQ ? undefined : "/catalog"}
              secondaryActionLabel={debouncedQ ? undefined : "Switch to Wishlist"}
              onSecondaryAction={debouncedQ ? undefined : () => handleTabChange("wishlist")}
            />
          </div>
          ) : (
            <>
              <div className="space-y-3">
                {wishlistQuery.data!.data.map((item) => (
                  <WishlistItemCard key={item.id} item={item} />
                ))}
              </div>

              <Pagination
                page={page}
                totalPages={wishlistQuery.data!.meta.totalPages}
                onPageChange={setPage}
              />
            </>
          )}
        </section>
      )}

      <EditCollectionModal item={editingItem} onClose={() => setEditingItem(null)} />
    </div>
  );
}