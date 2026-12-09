import { useEffect, useState } from "react";
import { Link, Navigate, useLocation, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, Plus, Search, X } from "lucide-react";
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
      <div className="space-y-6">
        <div className="h-16 animate-pulse rounded-xl bg-white/70" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-36 animate-pulse rounded-2xl bg-white" />
          ))}
        </div>
      </div>
    );
  }

  const counts = collectionQuery.data?.meta.counts ?? {
    all: 0,
    owned: 0,
    listened: 0,
  };

  return (
    <div className="space-y-6 pb-6">
      {/* Header Row: Title & Subtitle di kiri, Search & + Log Album di kanan */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-navy-950">
            My Library
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Kelola koleksi rilisan fisik/digital dan daftar album incaranmu.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-64">
            <Search
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search Album"
              aria-label="Search album or artist in library"
              className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-10 pr-8 text-sm text-navy-900 placeholder:text-slate-400 outline-none transition hover:border-slate-300 focus:border-brand focus:ring-2 focus:ring-brand/20"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-navy-900"
              >
                <X size={15} />
              </button>
            )}
          </div>

          <Link
            to="/catalog"
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-navy-900 shadow-xs transition hover:border-brand hover:text-brand"
          >
            <Plus size={16} />
            Log Album
          </Link>
        </div>
      </div>

      {/* Main Tabs: 2 kolom penuh dengan underline hijau */}
      <div className="grid grid-cols-2 border-b border-slate-200">
        {(
          [
            { key: "collection", label: "Collection" },
            { key: "wishlist", label: "Wishlist" },
          ] as const
        ).map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => handleTabChange(tab.key)}
              className={`relative pb-3.5 text-center text-sm font-semibold transition ${
                isActive
                  ? "text-navy-950"
                  : "text-slate-500 hover:text-navy-900"
              }`}
            >
              {tab.label}
              {isActive && (
                <span className="absolute bottom-0 left-1/2 h-0.75 w-14 -translate-x-1/2 rounded-full bg-brand" />
              )}
            </button>
          );
        })}
      </div>

      {/* Baris Sub-filter Status & Sort */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {activeTab === "collection" ? (
          <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-1 shadow-xs">
            {(
              [
                { key: "all", label: "All", count: counts.all },
                { key: "owned", label: "Owned", count: counts.owned },
                { key: "listened", label: "Listened", count: counts.listened },
              ] as const
            ).map((pill) => {
              const isActive = statusFilter === pill.key;
              return (
                <button
                  key={pill.key}
                  type="button"
                  onClick={() => {
                    setStatusFilter(pill.key);
                    setPage(1);
                  }}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                    isActive
                      ? "bg-brand text-white shadow-xs"
                      : "text-slate-600 hover:text-navy-950"
                  }`}
                >
                  {pill.label} ({pill.count})
                </button>
              );
            })}
          </div>
        ) : (
          <div />
        )}

        <div className="relative">
          <select
            aria-label="Sort library items"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value as LibrarySort);
              setPage(1);
            }}
            className="h-9 cursor-pointer appearance-none rounded-lg border border-slate-200 bg-white pl-3.5 pr-9 text-xs font-medium text-navy-900 shadow-xs outline-none transition hover:border-slate-300 focus:border-brand focus:ring-2 focus:ring-brand/20"
          >
            <option value="recent">Sort: Recently Added</option>
            <option value="title">Sort: Title (A–Z)</option>
          </select>
          <ChevronDown
            size={14}
            aria-hidden="true"
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === "collection" ? (
        <section className="space-y-6">
          {collectionQuery.isLoading ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-white"
                />
              ))}
            </div>
          ) : collectionQuery.isError ? (
            <ErrorState
              message="Failed to load collection."
              onRetry={() => collectionQuery.refetch()}
            />
          ) : (collectionQuery.data?.data.length ?? 0) === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">
              <EmptyState
                icon={null}
                title={
                  debouncedQ
                    ? "No matching albums in collection"
                    : "Your collection is empty"
                }
                description={
                  debouncedQ
                    ? "Try a different search keyword or status filter."
                    : "Add albums you own or have listened to. You can record the exact edition — format, country, and label — or just the album."
                }
                actionLabel={debouncedQ ? undefined : "Explore catalog"}
                actionTo={debouncedQ ? undefined : "/catalog"}
                secondaryActionLabel={
                  debouncedQ ? undefined : "Switch to Wishlist"
                }
                onSecondaryAction={
                  debouncedQ ? undefined : () => handleTabChange("wishlist")
                }
              />
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {collectionQuery.data!.data.map((item) => (
                  <CollectionItemCard
                    key={item.id}
                    item={item}
                    onEdit={setEditingItem}
                  />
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
        <section className="space-y-6">
          {wishlistQuery.isLoading ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-white"
                />
              ))}
            </div>
          ) : wishlistQuery.isError ? (
            <ErrorState
              message="Failed to load wishlist."
              onRetry={() => wishlistQuery.refetch()}
            />
          ) : (wishlistQuery.data?.data.length ?? 0) === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">
              <EmptyState
                icon={null}
                title={
                  debouncedQ
                    ? "No matching albums in wishlist"
                    : "Your wishlist is empty"
                }
                description={
                  debouncedQ
                    ? "Try a different search keyword."
                    : "Save albums you want to pick up or listen to later."
                }
                actionLabel={debouncedQ ? undefined : "Explore catalog"}
                actionTo={debouncedQ ? undefined : "/catalog"}
                secondaryActionLabel={
                  debouncedQ ? undefined : "Switch to Collection"
                }
                onSecondaryAction={
                  debouncedQ ? undefined : () => handleTabChange("collection")
                }
              />
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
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

      <EditCollectionModal
        item={editingItem}
        onClose={() => setEditingItem(null)}
      />
    </div>
  );
}