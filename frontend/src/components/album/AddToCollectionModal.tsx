import { useEffect, useState } from "react";
import { ChevronDown, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useSaveCollection } from "@/hooks/useAlbumDetail";
import type { AlbumDetail, CollectionItem, CollectionStatus } from "@/types/api";

interface AddToCollectionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  album: AlbumDetail;
  existingItem: CollectionItem | null;
}

export default function AddToCollectionModal({
  open,
  onOpenChange,
  album,
  existingItem,
}: AddToCollectionModalProps) {
  const [status, setStatus] = useState<CollectionStatus>("owned");
  const [releaseId, setReleaseId] = useState<string>("");
  const [note, setNote] = useState<string>("");

  const saveMutation = useSaveCollection(album.id);

  useEffect(() => {
    if (open) {
      setStatus(existingItem?.status ?? "owned");
      setReleaseId(existingItem?.release?.id ?? "");
      setNote(existingItem?.note ?? "");
    }
  }, [open, existingItem]);

  const artistNames =
    album.artists.map((a) => a.name).join(", ") || "Unknown Artist";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedNote = note.trim();

    if (existingItem) {
      await saveMutation.mutateAsync({
        collectionId: existingItem.id,
        updatePayload: {
          status,
          releaseId: releaseId || null,
          note: trimmedNote || null,
        },
      });
    } else {
      await saveMutation.mutateAsync({
        addPayload: {
          albumId: album.id,
          status,
          releaseId: releaseId || null,
          note: trimmedNote || null,
        },
      });
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg rounded-xl border border-gray-300 bg-white p-6 shadow-sm">
        <DialogHeader className="space-y-1 text-left">
          <DialogTitle className="text-xl font-bold text-navy-900">
            {existingItem ? "Edit Collection Entry" : "Add to My Collection"}
          </DialogTitle>
          <DialogDescription className="text-sm text-slate-600">
            {album.title} — {artistNames}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Status toggle */}
          <div className="space-y-1.5">
            <label className="block text-sm font-semibold text-navy-900">
              Status
            </label>
            <div className="grid grid-cols-2 gap-3">
              {(["owned", "listened"] as const).map((val) => {
                const active = status === val;
                return (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setStatus(val)}
                    className={`rounded-lg border px-4 py-2.5 text-sm font-semibold capitalize transition ${
                      active
                        ? "border-brand bg-emerald-50 text-brand-dark"
                        : "border-gray-300 bg-white text-navy-900 hover:bg-page"
                    }`}
                  >
                    {val}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Edition select */}
          <div className="space-y-1.5">
            <label
              htmlFor="collection-edition"
              className="block text-sm font-semibold text-navy-900"
            >
              Edition (optional)
            </label>
            <div className="relative">
              <select
                id="collection-edition"
                value={releaseId}
                onChange={(e) => setReleaseId(e.target.value)}
                className="h-10 w-full cursor-pointer appearance-none rounded-lg border border-gray-300 bg-white pl-3.5 pr-9 text-sm text-navy-900 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
              >
                <option value="">
                  Album-level entry (no specific edition)
                </option>
                {album.releases.map((r) => (
                  <option key={r.id} value={r.id}>
                    {[r.format || "Edition", r.countryName || r.country, (r.releaseDate ?? r.date)?.slice(0, 4)]
                      .filter(Boolean)
                      .join(" · ")}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={15}
                aria-hidden="true"
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
            </div>
            <p className="text-xs text-slate-600">
              Pick a specific release to record format, country, and label. Leave
              empty to save the album only.
            </p>
          </div>

          {/* Acquired on (nonaktif karena belum ada field di API) */}
          <div className="space-y-1.5">
            <label
              htmlFor="collection-acquired"
              className="block text-sm font-semibold text-navy-900"
            >
              Acquired on (optional)
            </label>
            <input
              id="collection-acquired"
              type="date"
              disabled
              className="h-10 w-full cursor-not-allowed rounded-lg border border-gray-300 bg-page px-3 text-sm text-slate-600"
            />
            <p className="text-xs text-slate-600">
              Not supported by API yet.
            </p>
          </div>

          {/* Note */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="collection-note"
                className="block text-sm font-semibold text-navy-900"
              >
                Note (optional)
              </label>
              <span className="text-xs text-slate-600">{note.length}/500</span>
            </div>
            <textarea
              id="collection-note"
              rows={3}
              maxLength={500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Pressing condition, where you bought it, or listening notes..."
              className="w-full rounded-lg border border-gray-300 bg-white p-3 text-sm text-navy-900 placeholder:text-slate-400 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              disabled={saveMutation.isPending}
              className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-navy-900 hover:bg-page"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saveMutation.isPending}
              className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
            >
              {saveMutation.isPending && (
                <Loader2 size={15} className="animate-spin" />
              )}
              {existingItem ? "Save Changes" : "Add to Collection"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}