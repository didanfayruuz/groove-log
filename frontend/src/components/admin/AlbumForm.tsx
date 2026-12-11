import { useState } from "react";
import { ArrowLeft, CheckCircle2, ChevronDown, Disc3, Eye, Loader2, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { AdminAlbumDetail } from "@/features/admin/adminApi";
import {
  ArtistAutocomplete,
  GenreAutocomplete,
  type SelectedArtistItem,
  type SelectedGenreItem,
} from "./ArtistGenreAutocomplete";
import { AdminFieldError } from "./AdminFeedbackPrimitives";

export interface AlbumFormSubmitPayload {
  title: string;
  mbid: string | null;
  primaryType: string | null;
  firstReleaseDate: string | null;
  releaseYear: number | null;
  coverUrl: string | null;
  description: string | null;
  artistIds: string[];
  newArtists: string[];
  genreIds: string[];
  newGenres: string[];
  reason: string;
}

interface AlbumFormProps {
  mode: "create" | "edit";
  initialAlbum?: AdminAlbumDetail;
  isSubmitting: boolean;
  canManageCatalog: boolean;
  onSubmit: (payload: AlbumFormSubmitPayload) => Promise<void>;
  onCancel: () => void;
}

export default function AlbumForm({
  mode,
  initialAlbum,
  isSubmitting,
  canManageCatalog,
  onSubmit,
  onCancel,
}: AlbumFormProps) {
  const [title, setTitle] = useState(initialAlbum?.title ?? "");
  const [primaryType, setPrimaryType] = useState(
    initialAlbum?.primaryType ?? "Album"
  );
  const [firstReleaseDate, setFirstReleaseDate] = useState(
    initialAlbum?.firstReleaseDate ?? ""
  );
  const [coverUrl, setCoverUrl] = useState(initialAlbum?.coverUrl ?? "");
  const [mbid, setMbid] = useState(initialAlbum?.mbid ?? "");
  const [description, setDescription] = useState(initialAlbum?.description ?? "");
  const [artists, setArtists] = useState<SelectedArtistItem[]>(
    initialAlbum?.artists.map((a) => ({ id: a.id, name: a.name })) ?? []
  );
  const [genres, setGenres] = useState<SelectedGenreItem[]>(
    initialAlbum?.genres.map((g) => ({ id: g.id, name: g.name })) ?? []
  );
  const [reason, setReason] = useState("");

  // UI state toggle sesuai desain PNG (backend saat ini otomatis mempublikasikan ke katalog)
  const [publishMode, setPublishMode] = useState<"published" | "draft">("published");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const [errors, setErrors] = useState<{
    title?: string;
    artists?: string;
    date?: string;
    cover?: string;
    reason?: string;
  }>({});

  const validate = (): boolean => {
    const next: typeof errors = {};
    if (!title.trim()) next.title = "Judul album wajib diisi.";
    if (artists.length === 0) next.artists = "Minimal 1 artis wajib ditambahkan.";
    if (
      firstReleaseDate.trim() &&
      !/^\d{4}(-\d{2}(-\d{2})?)?$/.test(firstReleaseDate.trim())
    ) {
      next.date = "Format tanggal harus YYYY, YYYY-MM, atau YYYY-MM-DD.";
    }
    if (coverUrl.trim()) {
      try {
        const u = new URL(coverUrl.trim());
        if (u.protocol !== "http:" && u.protocol !== "https:") {
          next.cover = "URL cover harus diawali http:// atau https://";
        }
      } catch {
        next.cover = "Format URL cover tidak valid.";
      }
    }
    if (mode === "edit") {
      const r = reason.trim();
      if (r.length < 3 || r.length > 500) {
        next.reason = "Alasan perubahan (reason) wajib 3–500 karakter saat edit.";
      }
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const cleanDate = firstReleaseDate.trim() || null;
    const derivedYear =
      cleanDate && /^\d{4}/.test(cleanDate) ? Number(cleanDate.slice(0, 4)) : null;

    await onSubmit({
      title: title.trim(),
      mbid: mbid.trim() || null,
      primaryType: primaryType || null,
      firstReleaseDate: cleanDate,
      releaseYear: derivedYear,
      coverUrl: coverUrl.trim() || null,
      description: description.trim() || null,
      artistIds: artists.filter((a) => Boolean(a.id)).map((a) => a.id!),
      newArtists: artists.filter((a) => !a.id).map((a) => a.name),
      genreIds: genres.filter((g) => Boolean(g.id)).map((g) => g.id!),
      newGenres: genres.filter((g) => !g.id).map((g) => g.name),
      reason: reason.trim() || "Menambahkan album baru ke katalog",
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Header Action Bar */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="mt-0.5 inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm font-semibold text-navy-900 shadow-xs transition hover:bg-gray-50"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Kembali</span>
          </button>
          <div>
            <h1 className="text-2xl font-bold text-navy-900">
              {mode === "create" ? "Tambah Album Baru" : `Edit Album: ${initialAlbum?.title ?? ""}`}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {mode === "create"
                ? "Tambahkan metadata album baru ke dalam katalog GrooveLog."
                : "Perbarui metadata album dan sertakan alasan perubahan untuk audit log."}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setPreviewOpen(true)}
          className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-sm font-semibold text-navy-900 shadow-xs hover:bg-gray-50"
        >
          <Eye className="h-4 w-4" />
          <span>Pratinjau</span>
        </button>
      </div>

      {/* Layout 2 Kolom */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Kolom Kiri */}
        <div className="space-y-6 lg:col-span-2">
          <section className="space-y-5 rounded-xl border border-gray-200 bg-white p-6 shadow-xs">
            <h2 className="text-base font-bold text-navy-900">Detail Album</h2>

            {/* Cover Preview & Input URL */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              <div className="flex h-36 w-36 shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-gray-300 bg-slate-50">
                {coverUrl.trim() ? (
                  <img
                    src={coverUrl}
                    alt="Preview cover"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-1 p-3 text-center text-slate-400">
                    <Upload className="h-6 w-6" />
                    <span className="text-[11px]">Cover Preview</span>
                  </div>
                )}
              </div>

              <div className="flex-1 space-y-2">
                <label
                  htmlFor="album-cover-url"
                  className="block text-sm font-semibold text-navy-900"
                >
                  URL Cover Album (http:// atau https://)
                </label>
                <input
                  id="album-cover-url"
                  type="url"
                  disabled={!canManageCatalog}
                  value={coverUrl}
                  onChange={(e) => setCoverUrl(e.target.value)}
                  placeholder="https://coverartarchive.org/..."
                  className="h-10 w-full rounded-lg border border-gray-200 px-3 text-sm outline-none focus:border-amber-500 disabled:bg-gray-50"
                />
                <AdminFieldError message={errors.cover} />
                {coverUrl && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={!canManageCatalog}
                      onClick={() => setCoverUrl("")}
                      className="text-xs font-semibold text-red-600 hover:underline"
                    >
                      Hapus cover
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Judul */}
            <div>
              <label
                htmlFor="album-title"
                className="mb-1.5 block text-sm font-semibold text-navy-900"
              >
                Judul Album *
              </label>
              <input
                id="album-title"
                type="text"
                disabled={!canManageCatalog}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Rumours"
                className="h-10 w-full rounded-lg border border-gray-200 px-3 text-sm outline-none focus:border-amber-500 disabled:bg-gray-50"
              />
              <AdminFieldError message={errors.title} />
            </div>

            {/* Artis */}
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-navy-900">
                Artis *
              </label>
              <ArtistAutocomplete
                selected={artists}
                onChange={setArtists}
                disabled={!canManageCatalog}
              />
              <AdminFieldError message={errors.artists} />
            </div>

            {/* Tipe & Tanggal Rilis */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="album-type"
                  className="mb-1.5 block text-sm font-semibold text-navy-900"
                >
                  Tipe Rilis
                </label>
                <div className="relative">
                  <select
                    id="album-type"
                    disabled={!canManageCatalog}
                    value={primaryType}
                    onChange={(e) => setPrimaryType(e.target.value)}
                    className="h-10 w-full cursor-pointer appearance-none rounded-lg border border-gray-200 bg-white pl-3.5 pr-9 text-sm outline-none focus:border-amber-500 disabled:cursor-not-allowed disabled:bg-gray-50"
                  >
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
              </div>

              <div>
                <label
                  htmlFor="album-date"
                  className="mb-1.5 block text-sm font-semibold text-navy-900"
                >
                  Tanggal Rilis (YYYY / YYYY-MM-DD)
                </label>
                <input
                  id="album-date"
                  type="text"
                  disabled={!canManageCatalog}
                  value={firstReleaseDate}
                  onChange={(e) => setFirstReleaseDate(e.target.value)}
                  placeholder="1977-02-04"
                  className="h-10 w-full rounded-lg border border-gray-200 px-3 text-sm outline-none focus:border-amber-500 disabled:bg-gray-50"
                />
                <AdminFieldError message={errors.date} />
              </div>
            </div>

            {/* MBID opsional */}
            <div>
              <label
                htmlFor="album-mbid"
                className="mb-1.5 block text-sm font-semibold text-navy-900"
              >
                MusicBrainz ID (opsional)
              </label>
              <input
                id="album-mbid"
                type="text"
                disabled={!canManageCatalog}
                value={mbid}
                onChange={(e) => setMbid(e.target.value)}
                placeholder="UUID MusicBrainz jika tersedia"
                className="h-10 w-full rounded-lg border border-gray-200 px-3 font-mono text-xs outline-none focus:border-amber-500 disabled:bg-gray-50"
              />
            </div>

            {/* Deskripsi */}
            <div>
              <label
                htmlFor="album-desc"
                className="mb-1.5 block text-sm font-semibold text-navy-900"
              >
                Deskripsi
              </label>
              <textarea
                id="album-desc"
                rows={4}
                maxLength={5000}
                disabled={!canManageCatalog}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ringkasan sejarah atau catatan editorial album..."
                className="w-full rounded-lg border border-gray-200 p-3 text-sm outline-none focus:border-amber-500 disabled:bg-gray-50"
              />
            </div>

            {/* Genre */}
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-navy-900">
                Genre
              </label>
              <GenreAutocomplete
                selected={genres}
                onChange={setGenres}
                disabled={!canManageCatalog}
              />
            </div>

            {/* Reason wajib di mode Edit (atau opsional di Create) */}
            <div>
              <label
                htmlFor="album-reason"
                className="mb-1.5 block text-sm font-semibold text-navy-900"
              >
                {mode === "edit"
                  ? "Alasan Perubahan (wajib, 3–500 karakter) *"
                  : "Catatan Audit Log (opsional)"}
              </label>
              <textarea
                id="album-reason"
                rows={2}
                maxLength={500}
                disabled={!canManageCatalog}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={
                  mode === "edit"
                    ? "Contoh: Perbaiki tahun rilis dan tambahkan genre rock"
                    : "Menambahkan album baru ke katalog"
                }
                className="w-full rounded-lg border border-gray-200 p-3 text-sm outline-none focus:border-amber-500 disabled:bg-gray-50"
              />
              <AdminFieldError message={errors.reason} />
            </div>
          </section>

          {/* Card Releases / Edisi (khusus Edit) */}
          {mode === "edit" && initialAlbum && (
            <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-xs">
              <h2 className="text-base font-bold text-navy-900">Releases / Edisi</h2>
              {initialAlbum.releases.length === 0 ? (
                <p className="mt-2 text-sm text-slate-500">
                  Belum ada data edisi rilis tercatat untuk album ini.
                </p>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-gray-100 text-slate-500 uppercase">
                      <tr>
                        <th className="py-2 pr-3">Format</th>
                        <th className="py-2 pr-3">Negara</th>
                        <th className="py-2 pr-3">Tanggal</th>
                        <th className="py-2">Barcode</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {initialAlbum.releases.map((rel) => (
                        <tr key={rel.id}>
                          <td className="py-2 pr-3 font-medium text-navy-900">
                            {rel.format ?? "—"}
                          </td>
                          <td className="py-2 pr-3 text-slate-600">{rel.country ?? "—"}</td>
                          <td className="py-2 pr-3 text-slate-600">
                            {rel.releaseDate ?? "—"}
                          </td>
                          <td className="py-2 font-mono text-slate-500">
                            {rel.barcode ?? "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}
        </div>

        {/* Kolom Kanan */}
        <div className="space-y-6">
          {/* Status Publikasi & Submit */}
          <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs space-y-4">
            <h2 className="text-base font-bold text-navy-900">Publikasi</h2>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPublishMode("published")}
                className={`rounded-lg border py-2 text-xs font-semibold transition ${
                  publishMode === "published"
                    ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                    : "border-gray-200 text-slate-600 hover:bg-gray-50"
                }`}
              >
                Published
              </button>
              <button
                type="button"
                onClick={() => {
                  setPublishMode("draft");
                  toast.info(
                    "Catatan: backend saat ini langsung mempublikasikan album ke katalog."
                  );
                }}
                className={`rounded-lg border py-2 text-xs font-semibold transition ${
                  publishMode === "draft"
                    ? "border-amber-500 bg-amber-50 text-amber-700"
                    : "border-gray-200 text-slate-600 hover:bg-gray-50"
                }`}
              >
                Draft
              </button>
            </div>

            <div className="flex flex-col gap-2 pt-2">
              <button
                type="submit"
                disabled={!canManageCatalog || isSubmitting}
                title={!canManageCatalog ? "Butuh akses admin" : undefined}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{mode === "create" ? "Tambahkan" : "Simpan perubahan"}</span>
              </button>

              <button
                type="button"
                onClick={onCancel}
                className="w-full rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-navy-900 hover:bg-gray-50"
              >
                Batalkan
              </button>
            </div>
          </section>

          {/* Checklist Sebelum Menyimpan */}
          <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs">
            <h3 className="text-sm font-bold text-navy-900">Sebelum menyimpan</h3>
            <ul className="mt-3 space-y-2 text-xs text-slate-600">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                <span>Judul dan minimal satu artis sudah benar.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                <span>URL cover diawali http:// atau https://.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                <span>Tanggal rilis berformat YYYY, YYYY-MM, atau YYYY-MM-DD.</span>
              </li>
            </ul>
          </section>

          {/* Card Info & Hapus (Edit Mode) */}
          {mode === "edit" && initialAlbum && (
            <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-5 shadow-xs">
              <h3 className="text-sm font-bold text-navy-900">Info</h3>
              <dl className="space-y-2 text-xs">
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">ID</dt>
                  <dd className="truncate font-mono text-navy-900">{initialAlbum.id}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Ditambahkan</dt>
                  <dd className="text-navy-900">
                    {new Date(initialAlbum.createdAt).toLocaleDateString("id-ID")}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Diubah</dt>
                  <dd className="text-navy-900">
                    {new Date(initialAlbum.updatedAt).toLocaleDateString("id-ID")}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Sumber</dt>
                  <dd className="capitalize text-navy-900">
                    {initialAlbum.metadataSource ?? "Manual"}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Releases</dt>
                  <dd className="font-semibold text-navy-900">
                    {initialAlbum.releases.length} edisi
                  </dd>
                </div>
              </dl>

              {/* TODO: Hubungkan jika endpoint DELETE /api/admin/albums/:id tersedia */}
              <button
                type="button"
                disabled={!canManageCatalog}
                onClick={() => setDeleteDialogOpen(true)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Hapus album</span>
              </button>
            </section>
          )}
        </div>
      </div>

      {/* Dialog Pratinjau */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="sm:max-w-md bg-white p-6">
          <DialogHeader>
            <DialogTitle>Pratinjau Kartu Album</DialogTitle>
            <DialogDescription>
              Tampilan ringkas album di katalog publik GrooveLog.
            </DialogDescription>
          </DialogHeader>
          <div className="flex gap-4 rounded-xl border border-gray-200 p-4">
            <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-100">
              {coverUrl ? (
                <img src={coverUrl} alt={title} className="h-full w-full object-cover" />
              ) : (
                <Disc3 className="h-8 w-8 text-slate-400" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase text-amber-600">{primaryType}</p>
              <p className="truncate text-base font-bold text-navy-900">
                {title || "Judul Album"}
              </p>
              <p className="truncate text-sm text-slate-600">
                {artists.map((a) => a.name).join(", ") || "Nama Artis"}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                {firstReleaseDate || "Tahun rilis belum diisi"}
              </p>
            </div>
          </div>
          <DialogFooter className="bg-transparent border-0 p-0 m-0">
            <button
              type="button"
              onClick={() => setPreviewOpen(false)}
              className="rounded-lg bg-navy-900 px-4 py-2 text-sm font-semibold text-white"
            >
              Tutup
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog Konfirmasi Hapus (Stub Backend) */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="sm:max-w-sm bg-white p-6">
          <DialogHeader>
            <DialogTitle>Hapus Album</DialogTitle>
            <DialogDescription>
              Endpoint penghapusan album permanen belum tersedia di API backend saat ini.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="bg-transparent border-0 p-0 m-0">
            <button
              type="button"
              onClick={() => {
                setDeleteDialogOpen(false);
                toast.info("Fitur hapus album menunggu endpoint DELETE di backend.");
              }}
              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white"
            >
              Mengerti
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </form>
  );
}