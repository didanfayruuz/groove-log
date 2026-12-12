import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, X } from "lucide-react";
import { toast } from "sonner";
import { albumsApi, ApiError, libraryApi } from "@/services/api";
import type { CollectionItem, CollectionStatus, UpdateCollectionPayload } from "@/types/api";

interface EditCollectionModalProps {
  item: CollectionItem | null;
  onClose: () => void;
}

export default function EditCollectionModal({ item, onClose }: EditCollectionModalProps) {
  const queryClient = useQueryClient();

  const [status, setStatus] = useState<CollectionStatus>("owned");
  const [releaseId, setReleaseId] = useState<string>("");
  const [note, setNote] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!item) return;
    setStatus(item.status);
    setReleaseId(item.release?.id ?? "");
    setNote(item.note ?? "");
    setError(null);
  }, [item]);

  useEffect(() => {
    if (!item) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [item, onClose]);

  const albumDetailQuery = useQuery({
    queryKey: ["album", item?.album.id],
    queryFn: () => albumsApi.detail(item!.album.id),
    enabled: Boolean(item?.album.id),
    staleTime: 5 * 60 * 1000,
  });

  const updateMutation = useMutation({
    mutationFn: (payload: UpdateCollectionPayload) =>
      libraryApi.updateCollection(item!.id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-collection"] });
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      queryClient.invalidateQueries({ queryKey: ["my-library", item?.album.id] });
      queryClient.invalidateQueries({ queryKey: ["album-library", item?.album.id] });
      queryClient.invalidateQueries({ queryKey: ["community-feed"] });
      toast.success("Koleksi berhasil diperbarui!");
      onClose();
    },
    onError: (err) => {
      setError(err instanceof ApiError ? err.message : "Gagal memperbarui item koleksi.");
    },
  });

  if (!item) return null;

  const releases = albumDetailQuery.data?.releases ?? [];

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (note.trim().length > 500) {
      setError("Catatan maksimal 500 karakter.");
      return;
    }

    updateMutation.mutate({
      status,
      releaseId: releaseId || null,
      note: note.trim() ? note.trim() : null,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Edit Collection Item"
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-navy-950">Edit Collection Item</h2>
            <p className="truncate text-xs text-slate-500">{item.album.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-slate-400 transition hover:bg-gray-100 hover:text-navy-900"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          {/* Status */}
          <div className="space-y-1.5">
            <span className="block text-sm font-semibold text-navy-900">Status</span>
            <div className="grid grid-cols-2 gap-2">
              {(["owned", "listened"] as const).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setStatus(opt)}
                  className={`rounded-lg border px-3 py-2 text-sm font-semibold capitalize transition ${
                    status === opt
                      ? "border-brand bg-brand/10 text-brand-dark"
                      : "border-gray-200 bg-white text-slate-600 hover:bg-gray-50"
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          {/* Edition / Release */}
          <div className="space-y-1.5">
            <label htmlFor="collection-release" className="block text-sm font-semibold text-navy-900">
              Edition / Release (Opsional)
            </label>
            <div className="relative">
              <select
                id="collection-release"
                value={releaseId}
                onChange={(e) => setReleaseId(e.target.value)}
                disabled={albumDetailQuery.isLoading}
                className="w-full cursor-pointer appearance-none rounded-lg border border-gray-200 bg-white py-2.5 pl-3.5 pr-9 text-sm text-navy-900 outline-none focus:border-brand disabled:cursor-not-allowed disabled:opacity-60"
              >
                <option value="">Any / No specific edition</option>
                {releases.map((rel) => {
                  const year = rel.releaseDate?.slice(0, 4) || rel.date?.slice(0, 4);
                  const meta = [rel.format, rel.country, year].filter(Boolean).join(" • ");
                  return (
                    <option key={rel.id} value={rel.id}>
                      {rel.title || item.album.title}
                      {meta ? ` (${meta})` : ""}
                    </option>
                  );
                })}
              </select>
              <ChevronDown
                size={15}
                aria-hidden="true"
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
            </div>
          </div>

          {/* Personal Note */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="collection-note" className="block text-sm font-semibold text-navy-900">
                Personal Note
              </label>
              <span className="text-xs text-slate-400">{note.length}/500</span>
            </div>
            <textarea
              id="collection-note"
              rows={3}
              maxLength={500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Mis. Pressing Jepang 1977, kondisi NM..."
              className="w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-navy-900 placeholder:text-slate-400 outline-none focus:border-brand"
            />
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-gray-100 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-navy-900 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={updateMutation.isPending}
              className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-dark disabled:opacity-60"
            >
              {updateMutation.isPending ? "Saving..." : "Save changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}