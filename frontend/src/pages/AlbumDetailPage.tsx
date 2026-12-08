import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, ChevronRight, Heart, MessageSquarePlus } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";
import ReviewCard from "@/components/reviews/ReviewCard";
import ReviewCommentsModal from "@/components/reviews/ReviewCommentsModal";
import ReportReviewModal from "@/components/reviews/ReportReviewModal";
import AlbumCover from "@/components/shared/AlbumCover";
import AlbumTypeBadge from "@/components/shared/AlbumTypeBadge";
import Pagination from "@/components/shared/Pagination";
import { EmptyState, ErrorState } from "@/components/shared/States";
import { useAuth } from "@/context/AuthContext";
import AddToCollectionModal from "@/features/albums/components/AddToCollectionModal";
import AlbumDetailSkeleton from "@/features/albums/components/AlbumDetailSkeleton";
import GuestLoginPromptModal from "@/features/albums/components/GuestLoginPromptModal";
import RatingBreakdown from "@/features/albums/components/RatingBreakdown";
import ReleasesSection from "@/features/albums/components/ReleasesSection";
import TracklistSection from "@/features/albums/components/TracklistSection";
import { albumsApi, ApiError, communityApi, libraryApi, reviewsApi } from "@/services/api";
import type { Review, ReviewListParams } from "@/types/api";

export default function AlbumDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [reviewSort, setReviewSort] = useState<NonNullable<ReviewListParams["sort"]>>("newest");
  const [reviewPage, setReviewPage] = useState(1);

  const [guestPromptAction, setGuestPromptAction] = useState<string | null>(null);
  const [collectionModalOpen, setCollectionModalOpen] = useState(false);
  const [commentsReview, setCommentsReview] = useState<Review | null>(null);
  const [reportReview, setReportReview] = useState<Review | null>(null);

  const albumQuery = useQuery({
    queryKey: ["album", id],
    queryFn: () => albumsApi.detail(id!),
    enabled: Boolean(id),
    retry: false,
  });

  const libraryQuery = useQuery({
    queryKey: ["album-library", id],
    queryFn: () => libraryApi.albumStatus(id!),
    enabled: Boolean(user && id),
  });

  const reviewsQuery = useQuery({
    queryKey: ["album-reviews", id, reviewSort, reviewPage],
    queryFn: () =>
      reviewsApi.listByAlbum(id!, { sort: reviewSort, page: reviewPage, limit: 10 }),
    enabled: Boolean(id),
  });

  const wishlistMutation = useMutation({
    mutationFn: async () => {
      const status = libraryQuery.data;
      if (status?.inWishlist && status.wishlistItemId) {
        await libraryApi.removeWishlist(status.wishlistItemId);
        return { added: false, wishlistItemId: null as string | null };
      }
      const created = await libraryApi.addWishlist(id!);
      return { added: true, wishlistItemId: created.id };
    },
    onSuccess: ({ added, wishlistItemId }) => {
      queryClient.setQueryData(
        ["album-library", id],
        (prev: typeof libraryQuery.data) => ({
          inCollection: prev?.inCollection ?? false,
          collectionItem: prev?.collectionItem ?? null,
          inWishlist: added,
          wishlistItemId,
        })
      );
      queryClient.invalidateQueries({ queryKey: ["album-library", id] });
      queryClient.invalidateQueries({ queryKey: ["my-wishlist"] });
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      toast.success(added ? "Added to your wishlist!" : "Removed from your wishlist.");
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Failed to update wishlist.");
    },
  });

  const likeMutation = useMutation({
    mutationFn: (review: Review) =>
      review.likedByMe
        ? communityApi.unlikeReview(review.id)
        : communityApi.likeReview(review.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["album-reviews", id] });
      queryClient.invalidateQueries({ queryKey: ["community-feed"] });
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Failed to update like.");
    },
  });

  if (albumQuery.isLoading) {
    return <AlbumDetailSkeleton />;
  }

  if (albumQuery.isError) {
    const isNotFound =
      albumQuery.error instanceof ApiError && albumQuery.error.status === 404;

    if (isNotFound) {
      return (
        <section aria-labelledby="album-not-found" className="py-16 text-center">
          <h1 id="album-not-found" className="text-2xl font-bold text-navy-950">
            Album not found
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            The album you are looking for does not exist or may have been removed.
          </p>
          <Link
            to="/catalog"
            className="mt-5 inline-flex items-center rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-dark"
          >
            Back to Catalog
          </Link>
        </section>
      );
    }

    return (
      <ErrorState
        message={
          albumQuery.error instanceof ApiError
            ? albumQuery.error.message
            : "Failed to load album details."
        }
        onRetry={() => albumQuery.refetch()}
      />
    );
  }

  const album = albumQuery.data;
  if (!album) return null;

  const artistNames = album.artists.map((a) => a.name).join(", ") || "Unknown Artist";
  const libraryStatus = libraryQuery.data;
  const inCollection = Boolean(libraryStatus?.inCollection);
  const inWishlist = Boolean(libraryStatus?.inWishlist);
  const collectionStatusLabel =
    libraryStatus?.collectionItem?.status === "listened" ? "Listened" : "Owned";

  const typeLabel =
    album.secondaryTypes && album.secondaryTypes.length > 0
      ? album.secondaryTypes[0]
      : (album.primaryType ?? "Album");
  const formatLabel = album.format || album.formats?.[0] || "—";
  const labelText = album.label
    ? album.label.catalogNumber
      ? `${album.label.name} (${album.label.catalogNumber})`
      : album.label.name
    : "—";

  const reviews = reviewsQuery.data?.data ?? [];
  const reviewsMeta = reviewsQuery.data?.meta;

  const requireAuth = (actionLabel: string) => {
    setGuestPromptAction(actionLabel);
  };

  const handleWishlistClick = () => {
    if (!user) {
      requireAuth("add to your wishlist");
      return;
    }
    wishlistMutation.mutate();
  };

  const handleCollectionClick = () => {
    if (!user) {
      requireAuth("add to your collection");
      return;
    }
    setCollectionModalOpen(true);
  };

  const handleWriteReviewClick = () => {
    if (!user) {
      requireAuth("write a review");
      return;
    }
    toast.info("Write / Edit Review form (module K-4) will be connected here next.");
  };

  const handleLikeToggle = (review: Review) => {
    if (!user) {
      requireAuth("like this review");
      return;
    }
    likeMutation.mutate(review);
  };

  const handleOpenReport = (review: Review) => {
    if (!user) {
      requireAuth("report this review");
      return;
    }
    setReportReview(review);
  };

  return (
    <article className="space-y-6">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-500">
          <li>
            <Link to="/catalog" className="transition hover:text-navy-950">
              Catalog
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight size={14} className="text-slate-400" />
          </li>
          <li aria-current="page" className="truncate font-semibold text-navy-950">
            {album.title}
          </li>
        </ol>
      </nav>

      {/* Album Hero & Metadata */}
      <section
        aria-labelledby="album-title"
        className="grid gap-6 rounded-2xl border border-gray-200 bg-white p-5 sm:p-6 md:grid-cols-[260px_1fr] lg:grid-cols-[300px_1fr]"
      >
        <figure className="aspect-square w-full overflow-hidden rounded-xl border border-gray-200 bg-gray-100">
          <AlbumCover
            key={album.id}
            album={album}
            className="h-full w-full object-cover"
            iconSize={64}
          />
        </figure>

        <div className="flex min-w-0 flex-col justify-between gap-5">
          <div className="space-y-4">
            <header className="flex items-start justify-between gap-4">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1
                    id="album-title"
                    className="text-2xl font-extrabold tracking-tight text-navy-950 sm:text-3xl"
                  >
                    {album.title}
                  </h1>
                  <AlbumTypeBadge album={album} />
                </div>
                <p className="text-base font-medium text-slate-600">{artistNames}</p>
              </div>

              <button
                type="button"
                onClick={handleWishlistClick}
                disabled={wishlistMutation.isPending}
                aria-pressed={inWishlist}
                aria-label={inWishlist ? "Remove from wishlist" : "Add to wishlist"}
                title={inWishlist ? "Wishlisted" : "Add to Wishlist"}
                className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition disabled:opacity-50 ${
                  inWishlist
                    ? "border-red-200 bg-red-50 text-red-600"
                    : "border-gray-200 bg-white text-slate-500 hover:border-gray-300 hover:text-navy-950"
                }`}
              >
                <Heart
                  size={20}
                  className={inWishlist ? "fill-red-500 text-red-500" : ""}
                  aria-hidden="true"
                />
              </button>
            </header>

            {album.genres.length > 0 && (
              <ul aria-label="Genres" className="flex flex-wrap gap-1.5">
                {album.genres.map((genre) => (
                  <li
                    key={genre}
                    className="rounded-full border border-gray-200 bg-gray-50 px-2.5 py-0.5 text-xs font-medium text-navy-900"
                  >
                    {genre}
                  </li>
                ))}
              </ul>
            )}

            <dl className="grid grid-cols-2 gap-x-6 gap-y-3 border-y border-gray-100 py-3 sm:grid-cols-4">
              <div>
                <dt className="text-[11px] font-medium text-slate-400">First released</dt>
                <dd className="mt-0.5 text-sm font-semibold text-navy-950">
                  {album.releaseYear ?? album.firstReleaseDate ?? "—"}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-medium text-slate-400">Type</dt>
                <dd className="mt-0.5 text-sm font-semibold text-navy-950">{typeLabel}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-medium text-slate-400">Label</dt>
                <dd className="mt-0.5 truncate text-sm font-semibold text-navy-950" title={labelText}>
                  {labelText}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-medium text-slate-400">Format</dt>
                <dd className="mt-0.5 text-sm font-semibold text-navy-950">{formatLabel}</dd>
              </div>
            </dl>

            {album.description && (
              <p className="text-sm leading-relaxed text-slate-600">{album.description}</p>
            )}

            <RatingBreakdown
              averageRating={album.averageRating}
              reviewCount={album.reviewCount}
              breakdown={album.ratingBreakdown ?? []}
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleCollectionClick}
              className={`inline-flex h-10 items-center gap-2 rounded-lg px-5 text-sm font-semibold transition ${
                inCollection
                  ? "border border-brand bg-brand/10 text-brand hover:bg-brand/15"
                  : "bg-brand text-white hover:bg-brand-dark"
              }`}
            >
              {inCollection && <Check size={16} aria-hidden="true" />}
              <span>
                {inCollection ? `In Collection (${collectionStatusLabel})` : "Add to Collection"}
              </span>
            </button>

            <button
              type="button"
              onClick={handleWriteReviewClick}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-navy-950 px-5 text-sm font-semibold text-white transition hover:bg-navy-900"
            >
              <MessageSquarePlus size={16} aria-hidden="true" />
              <span>Write a Review</span>
            </button>
          </div>
        </div>
      </section>

      {/* Main 2-Column Content: Tracklist + Releases (left) | Reviews (right) */}
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_1.15fr]">
        <div className="space-y-6">
          <TracklistSection
            tracklist={album.tracklist}
            enrichmentStatus={album.enrichment?.status}
          />
          <ReleasesSection releases={album.releases ?? []} />
        </div>

        <section
          aria-labelledby="reviews-heading"
          className="rounded-2xl border border-gray-200 bg-white p-5"
        >
          <header className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="reviews-heading" className="text-base font-bold text-navy-950">
              Reviews {reviewsMeta ? `(${reviewsMeta.total})` : ""}
            </h2>

            <div className="flex items-center gap-2">
              <label htmlFor="review-sort" className="sr-only">
                Sort reviews
              </label>
              <select
                id="review-sort"
                value={reviewSort}
                onChange={(e) => {
                  setReviewSort(e.target.value as NonNullable<ReviewListParams["sort"]>);
                  setReviewPage(1);
                }}
                className="h-9 rounded-lg border border-gray-300 bg-white px-3 text-xs font-medium text-navy-950 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
              >
                <option value="newest">Sort: Newest</option>
                <option value="highest">Sort: Highest</option>
                <option value="lowest">Sort: Lowest</option>
              </select>
            </div>
          </header>

          <div className="mt-4 space-y-3">
            {reviewsQuery.isLoading ? (
              <p className="py-8 text-center text-sm text-slate-500">Loading reviews...</p>
            ) : reviewsQuery.isError ? (
              <ErrorState
                message="Failed to load reviews."
                onRetry={() => reviewsQuery.refetch()}
              />
            ) : reviews.length === 0 ? (
              <EmptyState
                title="No reviews yet"
                description="Be the first member to share your thoughts on this album."
              />
            ) : (
              <>
                <ul className="space-y-3">
                  {reviews.map((review) => (
                    <li key={review.id}>
                      <ReviewCard
                        review={review}
                        currentUserId={user?.id}
                        onLikeToggle={handleLikeToggle}
                        onOpenComments={setCommentsReview}
                        onOpenReport={handleOpenReport}
                        likePending={likeMutation.isPending}
                      />
                    </li>
                  ))}
                </ul>

                {reviewsMeta && reviewsMeta.totalPages > 1 && (
                  <div className="pt-2">
                    <Pagination
                      page={reviewsMeta.page}
                      totalPages={reviewsMeta.totalPages}
                      onPageChange={setReviewPage}
                    />
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      </div>

      {/* Modals */}
      <GuestLoginPromptModal
        open={Boolean(guestPromptAction)}
        actionLabel={guestPromptAction ?? "continue"}
        onClose={() => setGuestPromptAction(null)}
      />

      <AddToCollectionModal
        open={collectionModalOpen}
        album={album}
        existingItem={libraryStatus?.collectionItem ?? null}
        onClose={() => setCollectionModalOpen(false)}
      />

      <ReviewCommentsModal
        review={commentsReview}
        albumId={album.id}
        onClose={() => setCommentsReview(null)}
        onRequireAuth={requireAuth}
      />

      <ReportReviewModal
        review={reportReview}
        onClose={() => setReportReview(null)}
      />
    </article>
  );
}
