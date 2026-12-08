import { Heart, Loader2, PenLine, Plus, Check, Star } from "lucide-react";
import AlbumCover from "@/components/shared/AlbumCover";
import AlbumTypeBadge from "@/components/shared/AlbumTypeBadge";
import type { AlbumDetail, Release } from "@/types/api";

interface AlbumHeaderCardProps {
  album: AlbumDetail;
  selectedRelease: Release | null;
  inCollection: boolean;
  inWishlist: boolean;
  wishlistPending: boolean;
  hasOwnReview: boolean;
  onAddToCollection: () => void;
  onToggleWishlist: () => void;
  onWriteReview: () => void;
}

export default function AlbumHeaderCard({
  album,
  selectedRelease,
  inCollection,
  inWishlist,
  wishlistPending,
  hasOwnReview,
  onAddToCollection,
  onToggleWishlist,
  onWriteReview,
}: AlbumHeaderCardProps) {
  const artistNames =
    album.artists.map((a) => a.name).join(", ") || "Unknown Artist";

  const activeLabel =
    selectedRelease?.labels?.[0]?.name ?? album.label?.name ?? null;
  const activeFormat = selectedRelease?.format ?? album.format ?? null;

  return (
    <section className="relative rounded-xl border border-gray-300 bg-white p-6 shadow-sm">
      {/* Wishlist Heart Button */}
      <button
        type="button"
        onClick={onToggleWishlist}
        disabled={wishlistPending}
        aria-label={inWishlist ? "Remove from wishlist" : "Add to wishlist"}
        className="absolute right-5 top-5 inline-flex h-10 w-10 items-center justify-center rounded-full border border-gray-300 bg-white text-navy-900 transition hover:border-brand disabled:opacity-60"
      >
        {wishlistPending ? (
          <Loader2 size={18} className="animate-spin text-slate-600" />
        ) : (
          <Heart
            size={18}
            className={
              inWishlist ? "fill-red-500 text-red-500" : "text-slate-600"
            }
          />
        )}
      </button>

      <div className="flex flex-col gap-6 md:flex-row">
        <div className="aspect-square w-full max-w-64 shrink-0 overflow-hidden rounded-xl bg-gray-100">
          <AlbumCover album={album} className="h-full w-full object-cover" />
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-between space-y-4">
          <div className="space-y-3 pr-10">
            <div>
              <h1 className="text-2xl font-bold text-navy-900 md:text-3xl">
                {album.title}
              </h1>
              <p className="mt-1 text-base text-slate-600">{artistNames}</p>
            </div>

            {album.genres.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {album.genres.map((genre) => (
                  <span
                    key={genre}
                    className="rounded-full bg-page px-3 py-1 text-xs font-medium capitalize text-slate-600"
                  >
                    {genre}
                  </span>
                ))}
              </div>
            )}

            {/* 4 Kolom Metadata */}
            <div className="grid grid-cols-2 gap-4 border-t border-gray-200 pt-3 sm:grid-cols-4">
              <div>
                <p className="text-xs text-slate-600">First released</p>
                <p className="mt-0.5 text-sm font-semibold text-navy-900">
                  {album.releaseYear ?? "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-600">Type</p>
                <div className="mt-0.5">
                  {album.primaryType ? (
                    <AlbumTypeBadge album={album} />
                  ) : (
                    <span className="text-sm font-semibold text-navy-900">—</span>
                  )}
                </div>
              </div>
              <div>
                <p className="text-xs text-slate-600">Label</p>
                <p className="mt-0.5 truncate text-sm font-semibold text-navy-900">
                  {activeLabel ?? "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-600">Format</p>
                <p className="mt-0.5 truncate text-sm font-semibold text-navy-900">
                  {activeFormat ?? "—"}
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            {/* Average Rating */}
            <div className="flex items-center gap-2">
              <Star size={20} className="fill-gold text-gold" />
              {album.reviewCount > 0 && album.averageRating != null ? (
                <>
                  <span className="text-xl font-bold text-gold">
                    {album.averageRating.toFixed(1)}
                  </span>
                  <span className="text-sm text-slate-600">
                    Average of {album.reviewCount} published{" "}
                    {album.reviewCount === 1 ? "review" : "reviews"}
                  </span>
                </>
              ) : (
                <span className="text-sm font-medium text-slate-600">
                  No ratings yet
                </span>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onAddToCollection}
                className="inline-flex items-center gap-2 rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-dark"
              >
                {inCollection ? <Check size={16} /> : <Plus size={16} />}
                {inCollection ? "In Collection" : "Add to Collection"}
              </button>

              <button
                type="button"
                onClick={onWriteReview}
                className="inline-flex items-center gap-2 rounded-lg bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-navy-800"
              >
                <PenLine size={16} />
                {hasOwnReview ? "Edit Your Review" : "Write a Review"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}