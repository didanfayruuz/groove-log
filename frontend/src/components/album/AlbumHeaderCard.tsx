import { Link } from "react-router-dom";
import { Check, Heart, Loader2, PenLine, Plus, Star } from "lucide-react";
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
    <section className="relative rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
      {/* Wishlist Heart Button */}
      <button
        type="button"
        onClick={onToggleWishlist}
        disabled={wishlistPending}
        aria-label={inWishlist ? "Remove from wishlist" : "Add to wishlist"}
        aria-pressed={inWishlist}
        title={inWishlist ? "Remove from wishlist" : "Add to wishlist"}
        className={`absolute right-5 top-5 inline-flex h-10 w-10 items-center justify-center rounded-full border transition disabled:opacity-60 ${
          inWishlist
            ? "border-red-200 bg-red-50 text-red-500 hover:border-red-300 hover:bg-red-100/70"
            : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-red-500"
        }`}
      >
        {wishlistPending ? (
          <Loader2 size={18} className="animate-spin text-slate-500" />
        ) : (
          <Heart
            size={18}
            fill={inWishlist ? "currentColor" : "none"}
            className={
              inWishlist ? "fill-red-500 text-red-500" : "text-current"
            }
          />
        )}
      </button>

      <div className="flex flex-col gap-6 md:flex-row">
        <div className="aspect-square w-full max-w-64 shrink-0 overflow-hidden rounded-xl bg-slate-100 md:max-w-72">
          <AlbumCover album={album} className="h-full w-full object-cover" />
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-between space-y-5">
          <div className="space-y-3 pr-12">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-navy-950 md:text-3xl">
                {album.title}
              </h1>
              <p className="mt-1 text-base text-slate-500">{artistNames}</p>
            </div>

            {album.genres.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {album.genres.map((genre) => (
                  <span
                    key={genre}
                    className="rounded-md bg-slate-100 px-3 py-1 text-xs font-medium capitalize text-navy-900"
                  >
                    {genre}
                  </span>
                ))}
              </div>
            )}

            {/* 4 Kolom Metadata */}
            <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-3.5 sm:grid-cols-4">
              <div>
                <p className="text-xs text-slate-500">First released</p>
                <p className="mt-0.5 text-sm font-semibold text-navy-950">
                  {album.releaseYear ?? "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Type</p>
                <div className="mt-0.5">
                  {album.primaryType ? (
                    <AlbumTypeBadge album={album} />
                  ) : (
                    <span className="text-sm font-semibold text-navy-950">
                      —
                    </span>
                  )}
                </div>
              </div>
              <div>
                <p className="text-xs text-slate-500">Label</p>
                <p className="mt-0.5 truncate text-sm font-semibold text-navy-950">
                  {activeLabel ?? "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Format</p>
                <p className="mt-0.5 truncate text-sm font-semibold text-navy-950">
                  {activeFormat ?? "—"}
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            {/* Average Rating (clickable to All Reviews page) */}
            <div>
              <Link
                to={`/albums/${album.id}/reviews`}
                className="group inline-flex items-center gap-2 rounded-md transition hover:opacity-90"
                title="See all reviews and rating breakdown"
              >
                <Star size={20} className="fill-gold text-gold" />
                {album.reviewCount > 0 && album.averageRating != null ? (
                  <>
                    <span className="text-xl font-bold text-gold">
                      {album.averageRating.toFixed(1)}
                    </span>
                    <span className="text-sm text-slate-500 underline-offset-4 group-hover:text-brand group-hover:underline">
                      Average of {album.reviewCount} published{" "}
                      {album.reviewCount === 1 ? "review" : "reviews"}
                    </span>
                  </>
                ) : (
                  <span className="text-sm font-medium text-slate-500 underline-offset-4 group-hover:text-brand group-hover:underline">
                    No ratings yet · See reviews
                  </span>
                )}
              </Link>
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
                className="inline-flex items-center gap-2 rounded-lg bg-navy-950 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-navy-800"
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