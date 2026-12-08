import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { X } from "lucide-react";
import { toast } from "sonner";
import { ApiError, libraryApi } from "@/services/api";
import type { AlbumDetail, CollectionItem, CollectionStatus } from "@/types/api";

interface AddToCollectionModalProps {
  open: boolean;
  album: AlbumDetail;
  existingItem: CollectionItem | null;
  onClose: () => void;
}

export default function AddToCollectionModal({
  open,
  album,
  existingItem,
  onClose,
}: AddToCollectionModalProps) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<CollectionStatus>("owned");
  const [releaseId, setReleaseId] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setStatus(existingItem?.status ?? "owned");
    setReleaseId(existingItem?.release?.id ?? "");
    setNote(existingItem?.note ?? "");
    setError(null);
  }, [open, existingItem]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const mutation = useMutation({
    mutationFn: async () => {
      const cleanNote = note.trim() ? note.trim() : null;
      const cleanReleaseId = releaseId || null;

      if (existingItem) {
        return libraryApi.updateCollection(existingItem.id, {
          status,
          releaseId: cleanReleaseId,
          note: cleanNote,
        });
      }
      return libraryApi.addCollection({
        albumId: album.id,
        status,
        releaseId: cleanReleaseId,
        note: cleanNote,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["album-library", album.id] });
      queryClient.invalidateQueries({ queryKey: ["my-collection"] });
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      queryClient.invalidateQueries({ queryKey: ["community-feed"] });
      toast.success(existingItem ? "Collection entry updated!" : "Added to your collection!");
      onClose();
    },
    onError: (err) => {
      setError(err instanceof ApiError ? err.message : "Failed to save collection entry.");
    },
  });

  if (!open) return null;

  const artistNames = album.artists.map((a) => a.name).join(", ") || "Unknown Artist";

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (note.trim().length > 500) {
      setError("Note must be 500 characters or less.");
      return;
    }
    mutation.mutate();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="collection-modal-title"
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-start justify-between border-b border-gray-200 px-5 py-4">
          <div className="min-w-0">
            <h2 id="collection-modal-title" className="text-base font-bold text-navy-950">
              {existingItem ? "Update Collection Entry" : "Add to My Collection"}
            </h2>
            <p className="mt-0.5 truncate text-xs text-slate-500">
              {album.title} — {artistNames}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-slate-400 transition hover:bg-gray-100 hover:text-navy-900"
          >
            <X size={18} />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
            >
              {error}
            </div>
          )}

          <fieldset className="space-y-1.5">
            <legend className="text-xs font-semibold text-navy-950">Status</legend>
            <div className="grid grid-cols-2 gap-2.5">
              {(["owned", "listened"] as const).map((opt) => {
                const active = status === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setStatus(opt)}
                    aria-pressed={active}
                    className={`h-10 rounded-lg border text-sm font-semibold capitalize transition ${
                      active
                        ? "border-brand bg-brand/5 text-brand"
                        : "border-gray-300 bg-white text-slate-700 hover:bg-gray-50"
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="space-y-1.5">
            <label htmlFor="collection-edition" className="block text-xs font-semibold text-navy-950">
              Edition (optional)
            </label>
            <select
              id="collection-edition"
              value={releaseId}
              onChange={(e) => setReleaseId(e.target.value)}
              className="h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-navy-950 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            >
              <option value="">Album-level entry (no specific edition)</option>
              {album.releases.map((rel) => {
                const parts = [
                  rel.format || rel.formatFamily || "Release",
                  rel.countryName || rel.country,
                  rel.releaseDate || rel.date,
                ].filter(Boolean);
                return (
                  <option key={rel.id} value={rel.id}>
                    {parts.join(" · ")}
                  </option>
                );
              })}
            </select>
            <p className="text-[11px] text-slate-500">
              Pick a specific release to record format, country, and label. Leave empty to save the
              album only.
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="collection-note" className="block text-xs font-semibold text-navy-950">
                Note (optional)
              </label>
              <span className="text-[11px] text-slate-400">{note.length} / 500</span>
            </div>
            <textarea
              id="collection-note"
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={500}
              placeholder="Add a personal note..."
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-navy-950 placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
            />
          </div>

          <footer className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-dark disabled:opacity-60"
            >
              {mutation.isPending
                ? "Saving..."
                : existingItem
                  ? "Save Changes"
                  : "Add to Collection"}
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}
