import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, Loader2, Pencil, Plus, Search, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import AlbumCover from "@/components/shared/AlbumCover";
import Pagination from "@/components/shared/Pagination";
import { EmptyState, ErrorState } from "@/components/shared/States";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { extractApiErrorMessage, type AdminAlbumItem } from "@/features/admin/adminApi";
import { useAdminPermissions } from "@/features/admin/useAdminMe";
import { useAdminAlbums, useDeleteAdminAlbum } from "@/features/admin/useAdminAlbums";
import {
  AdminFieldError,
  AdminTableSkeleton,
} from "@/components/admin/AdminFeedbackPrimitives";

export default function AdminCatalogPage() {
  const { permissions } = useAdminPermissions();
  const [search, setSearch] = useState("");
  const [primaryType, setPrimaryType] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "published" | "draft">("all");
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<AdminAlbumItem | null>(null);
  const [deleteReason, setDeleteReason] = useState("");
  const [deleteReasonError, setDeleteReasonError] = useState("");

  const albumsQuery = useAdminAlbums({
    page,
    limit: 15,
    q: search.trim() || undefined,
    primaryType: primaryType === "all" ? undefined : primaryType,
    sort: "created",
  });
  const deleteMutation = useDeleteAdminAlbum();

  const albums = albumsQuery.data?.data ?? [];
  const meta = albumsQuery.data?.meta;

  const openDeleteDialog = (album: AdminAlbumItem) => {
    setDeleteTarget(album);
    setDeleteReason("");
    setDeleteReasonError("");
  };

  const closeDeleteDialog = () => {
    if (deleteMutation.isPending) return;
    setDeleteTarget(null);
    setDeleteReason("");
    setDeleteReasonError("");
  };

  const handleConfirmDelete = async (e: FormEvent) => {
    e.preventDefault();
    if (!deleteTarget) return;

    const trimmed = deleteReason.trim();
    if (trimmed.length < 3 || trimmed.length > 500) {
      setDeleteReasonError("Alasan penghapusan wajib diisi (3–500 karakter).");
      return;
    }

    try {
      const deleted = await deleteMutation.mutateAsync({
        albumId: deleteTarget.id,
        reason: trimmed,
      });
      toast.success(`Album "${deleted.title}" berhasil dihapus dari katalog.`);
      if (albums.length === 1 && page > 1) {
        setPage((p) => Math.max(1, p - 1));
      }
      setDeleteTarget(null);
      setDeleteReason("");
      setDeleteReasonError("");
    } catch (err) {
      toast.error(extractApiErrorMessage(err, "Gagal menghapus album."));
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Catalog Management</h1>
          <p className="mt-1 text-sm text-slate-600">
            Kelola daftar album, artis, genre, dan metadata rilis di GrooveLog.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* TODO: Sambungkan jika endpoint import CSV tersedia di backend */}
          <button
            type="button"
            disabled={!permissions.canManageCatalog}
            title={!permissions.canManageCatalog ? "Butuh akses admin" : undefined}
            onClick={() =>
              toast.info("Fitur Impor CSV akan aktif setelah endpoint backend tersedia.")
            }
            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-sm font-semibold text-navy-900 shadow-xs hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Upload className="h-4 w-4" />
            <span>Impor CSV</span>
          </button>

          {permissions.canManageCatalog ? (
            <Link
              to="/admin/catalog/new"
              className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-3.5 py-2 text-sm font-semibold text-white shadow-xs hover:bg-amber-600"
            >
              <Plus className="h-4 w-4" />
              <span>+ Tambah</span>
            </Link>
          ) : (
            <button
              type="button"
              disabled
              title="Butuh akses admin"
              className="inline-flex cursor-not-allowed items-center gap-2 rounded-lg bg-amber-500 px-3.5 py-2 text-sm font-semibold text-white opacity-50"
            >
              <Plus className="h-4 w-4" />
              <span>+ Tambah</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 lg:max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cari judul album atau nama artis..."
              className="h-10 w-full rounded-lg border border-gray-200 bg-white pl-9 pr-3 text-sm outline-none focus:border-amber-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <select
                aria-label="Filter tipe rilis"
                value={primaryType}
                onChange={(e) => {
                  setPrimaryType(e.target.value);
                  setPage(1);
                }}
                className="h-8 cursor-pointer appearance-none rounded-lg border border-gray-200 bg-white pl-3.5 pr-9 text-xs font-semibold text-navy-900 outline-none focus:border-amber-500"
              >
                <option value="all">Semua Tipe</option>
                <option value="Album">Album</option>
                <option value="EP">EP</option>
                <option value="Single">Single</option>
                <option value="Live">Live</option>
                <option value="Compilation">Compilation</option>
              </select>
              <ChevronDown
                size={15}
                aria-hidden="true"
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
            </div>

            {(["all", "published", "draft"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold capitalize ${
                  statusFilter === st
                    ? "border-amber-500 bg-amber-50 text-amber-700"
                    : "border-gray-200 bg-white text-slate-600 hover:bg-gray-50"
                }`}
              >
                {st === "all" ? "All" : st}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Tabel Katalog */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xs">
        {albumsQuery.isLoading ? (
          <AdminTableSkeleton rows={7} cols={5} />
        ) : albumsQuery.isError ? (
          <ErrorState
            message="Gagal memuat daftar katalog album."
            onRetry={() => albumsQuery.refetch()}
          />
        ) : albums.length === 0 || statusFilter === "draft" ? (
          <EmptyState
            title={
              statusFilter === "draft"
                ? "Tidak ada album Draft"
                : "Belum ada album yang cocok"
            }
            description="Coba ubah filter atau tambahkan album baru ke katalog."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-gray-100 bg-slate-50/70 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Album</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Added Date</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {albums.map((alb) => (
                  <tr key={alb.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-md bg-gray-100">
                          <AlbumCover
                            album={{
                              title: alb.title,
                              coverUrl: alb.coverUrl,
                              fallbackCoverUrl: null,
                            }}
                            className="h-full w-full object-cover"
                            iconSize={20}
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-navy-900">
                            {alb.title}
                          </p>
                          <p className="truncate text-xs text-slate-500">
                            {alb.artists.map((a) => a.name).join(", ") || "Unknown"} ·{" "}
                            {alb.primaryType ?? "Album"}
                            {alb.releaseYear ? ` (${alb.releaseYear})` : ""}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3.5">
                      <span className="inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                        Published
                      </span>
                    </td>

                    <td className="px-4 py-3.5 text-xs text-slate-500">
                      {new Date(alb.createdAt).toLocaleDateString("id-ID", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>

                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-2">
                        {permissions.canManageCatalog ? (
                          <Link
                            to={`/admin/catalog/${alb.id}/edit`}
                            className="inline-flex items-center gap-1 rounded-md border border-gray-200 bg-white px-2.5 py-1 text-xs font-semibold text-navy-900 hover:bg-gray-50"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>Edit</span>
                          </Link>
                        ) : (
                          <button
                            type="button"
                            disabled
                            title="Butuh akses admin"
                            className="inline-flex cursor-not-allowed items-center gap-1 rounded-md border border-gray-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-400 opacity-50"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>Edit</span>
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={!permissions.canManageCatalog}
                          title={
                            !permissions.canManageCatalog
                              ? "Butuh akses admin"
                              : "Hapus album"
                          }
                          onClick={() => openDeleteDialog(alb)}
                          className="rounded-md border border-red-200 bg-red-50 p-1.5 text-red-600 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-40"
                          aria-label={`Hapus ${alb.title}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {meta && meta.totalPages > 1 && (
          <div className="border-t border-gray-100 px-5 py-3.5">
            <div className="[&>nav]:mt-0">
              <Pagination
                page={meta.page}
                totalPages={meta.totalPages}
                onPageChange={setPage}
              />
            </div>
          </div>
        )}
      </div>

      {/* Modal Konfirmasi Hapus Album */}
      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) closeDeleteDialog();
        }}
      >
        <DialogContent className="sm:max-w-md bg-white p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-navy-900">
              Hapus Album dari Katalog
            </DialogTitle>
            <DialogDescription>
              {deleteTarget
                ? `Album "${deleteTarget.title}" akan dihapus secara permanen beserta seluruh rilis, ulasan, koleksi, dan wishlist yang terkait.`
                : ""}
            </DialogDescription>
          </DialogHeader>

          {deleteTarget && (
            <form onSubmit={handleConfirmDelete} className="space-y-4">
              {(deleteTarget.reviewCount > 0 || deleteTarget.collectionCount > 0) && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                  Data terkait yang akan ikut terhapus:{" "}
                  <span className="font-semibold">
                    {deleteTarget.reviewCount} ulasan
                  </span>{" "}
                  dan{" "}
                  <span className="font-semibold">
                    {deleteTarget.collectionCount} entri koleksi
                  </span>
                  .
                </div>
              )}

              <div>
                <label
                  htmlFor="delete-album-reason"
                  className="mb-1.5 block text-sm font-semibold text-navy-900"
                >
                  Alasan penghapusan (wajib, 3–500 karakter)
                </label>
                <textarea
                  id="delete-album-reason"
                  rows={3}
                  maxLength={500}
                  value={deleteReason}
                  onChange={(e) => {
                    setDeleteReason(e.target.value);
                    if (deleteReasonError) setDeleteReasonError("");
                  }}
                  placeholder="Contoh: Entri duplikat atau metadata tidak valid..."
                  className={`w-full rounded-lg border p-3 text-sm outline-none focus:ring-2 ${
                    deleteReasonError
                      ? "border-red-500 focus:ring-red-200"
                      : "border-gray-200 focus:border-amber-500 focus:ring-amber-500/20"
                  }`}
                />
                <AdminFieldError message={deleteReasonError} />
              </div>

              <DialogFooter className="m-0 border-0 bg-transparent p-0">
                <button
                  type="button"
                  onClick={closeDeleteDialog}
                  disabled={deleteMutation.isPending}
                  className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-navy-900 hover:bg-gray-50 disabled:opacity-60"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={deleteMutation.isPending}
                  className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                >
                  {deleteMutation.isPending && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
                  Hapus Album
                </button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}