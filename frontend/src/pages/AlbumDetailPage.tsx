import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ChevronDown } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ApiError } from "@/services/api";
import Pagination from "@/components/shared/Pagination";
import { EmptyState, ErrorState } from "@/components/shared/States";
import LoginPromptDialog from "@/components/shared/LoginPromptDialog";
import AlbumDetailSkeleton from "@/components/album/AlbumDetailSkeleton";
import AlbumHeaderCard from "@/components/album/AlbumHeaderCard";
import TracklistCard from "@/components/album/TracklistCard";
import ReleasesEditionsCard from "@/components/album/ReleasesEditionsCard";
import AddToCollectionModal from "@/components/album/AddToCollectionModal";
import RatingSummaryCard from "@/components/reviews/RatingSummaryCard";
import ReviewCard from "@/components/reviews/ReviewCard";
import ReviewCommentsModal from "@/components/reviews/ReviewCommentsModal";
import ReportReviewModal from "@/components/reviews/ReportReviewModal";
import {
  useAlbumDetail,
  useAlbumReviews,
  useMyLibraryStatus,
  useMyReview,
  useToggleReviewLike,
  useToggleWishlist,
} from "@/hooks/useAlbumDetail";
import type { Review, ReviewListParams } from "@/types/api";

export default function AlbumDetailPage({
  onWriteReview,
}: {
  onWriteReview?: () => void;
}) {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [selectedReleaseId, setSelectedReleaseId] = useState<string>("");
  const [reviewSort, setReviewSort] =
    useState<NonNullable<ReviewListParams["sort"]>>("newest");
  const [reviewPage, setReviewPage] = useState<number>(1);
  const [showAllReviews, setShowAllReviews] = useState<boolean>(false);

  const [loginPromptTitle, setLoginPromptTitle] = useState<string | null>(null);
  const [collectionModalOpen, setCollectionModalOpen] = useState(false);
  const [commentReview, setCommentReview] = useState<Review | null>(null);
  const [reportReview, setReportReview] = useState<Review | null>(null);

  const {
    data: album,
    isLoading,
    isError,
    error,
    refetch,
  } = useAlbumDetail(id);

  const reviewLimit = showAllReviews ? 10 : 3;
  const reviewsQuery = useAlbumReviews(id, {
    sort: reviewSort,
    page: reviewPage,
    limit: reviewLimit,
  });

  const libraryQuery = useMyLibraryStatus(id, Boolean(user));
  const myReviewQuery = useMyReview(id, Boolean(user));
  const wishlistMutation = useToggleWishlist(id);
  const likeMutation = useToggleReviewLike(id);

  if (isLoading) {
    return <AlbumDetailSkeleton />;
  }

  if (isError) {
    if (error instanceof ApiError && error.status === 404) {
      return (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center shadow-xs">
          <h1 className="text-2xl font-bold text-navy-900">Album not found</h1>
          <p className="mt-2 text-sm text-slate-600">
            The album you are looking for could not be found.
          </p>
          <Link
            to="/catalog"
            className="mt-5 inline-block rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-dark"
          >
            Back to Catalog
          </Link>
        </div>
      );
    }

    return (
      <ErrorState
        message={
          error instanceof Error ? error.message : "Failed to load album detail."
        }
        onRetry={() => void refetch()}
      />
    );
  }

  if (!album) return null;

  const selectedRelease =
    album.releases.find((r) => r.id === selectedReleaseId) ?? null;
  const libraryStatus = libraryQuery.data;
  const reviews = reviewsQuery.data?.data ?? [];
  const reviewMeta = reviewsQuery.data?.meta;

  const handleAddToCollection = () => {
    if (!user) {
      setLoginPromptTitle("Log in to add to your collection");
      return;
    }
    setCollectionModalOpen(true);
  };

  const handleToggleWishlist = () => {
    if (!user) {
      setLoginPromptTitle("Log in to save to your wishlist");
      return;
    }
    wishlistMutation.mutate(libraryStatus);
  };

  const handleWriteReview = () => {
    if (!user) {
      setLoginPromptTitle("Log in to write a review");
      return;
    }
    if (onWriteReview) {
      onWriteReview();
      return;
    }
    navigate(`/albums/${album.id}/review`);
  };

  const handleLikeReview = (review: Review) => {
    if (!user) {
      setLoginPromptTitle("Log in to like reviews");
      return;
    }
    likeMutation.mutate({
      reviewId: review.id,
      likedByMe: Boolean(review.likedByMe),
    });
  };

  const handleOpenComments = (review: Review) => {
    if (!user) {
      setLoginPromptTitle("Log in to comment on reviews");
      return;
    }
    setCommentReview(review);
  };

  const handleOpenReport = (review: Review) => {
    if (!user) {
      setLoginPromptTitle("Log in to report reviews");
      return;
    }
    setReportReview(review);
  };

  return (
    <div className="space-y-6 pb-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-sm text-slate-500">
        <Link to="/catalog" className="transition hover:text-brand">
          Catalog
        </Link>
        <span>/</span>
        <span className="truncate font-medium text-navy-900">{album.title}</span>
      </nav>

      <AlbumHeaderCard
        album={album}
        selectedRelease={selectedRelease}
        inCollection={Boolean(libraryStatus?.inCollection)}
        inWishlist={Boolean(libraryStatus?.inWishlist)}
        wishlistPending={wishlistMutation.isPending}
        hasOwnReview={Boolean(myReviewQuery.data)}
        onAddToCollection={handleAddToCollection}
        onToggleWishlist={handleToggleWishlist}
        onWriteReview={handleWriteReview}
      />

      {/* Layout 2 Kolom Desktop */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-5">
          <TracklistCard album={album} />
          <ReleasesEditionsCard
            releases={album.releases}
            selectedReleaseId={selectedReleaseId}
            onSelectRelease={setSelectedReleaseId}
          />
        </div>

        <section className="space-y-4 lg:col-span-7">
          <RatingSummaryCard
            averageRating={album.averageRating}
            reviewCount={album.reviewCount}
            ratingBreakdown={album.ratingBreakdown}
          />

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <h2 className="text-lg font-bold text-navy-900">Reviews</h2>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                to={`/albums/${album.id}/reviews`}
                className="text-sm font-semibold text-brand transition hover:text-brand-dark hover:underline"
              >
                See all reviews →
              </Link>

              <div className="relative">
                <select
                  value={reviewSort}
                  onChange={(e) => {
                    setReviewSort(
                      e.target.value as NonNullable<ReviewListParams["sort"]>
                    );
                    setReviewPage(1);
                  }}
                  aria-label="Sort reviews"
                  className="h-9 cursor-pointer appearance-none rounded-lg border border-slate-200 bg-white pl-3.5 pr-9 text-sm font-medium text-navy-900 shadow-xs outline-none transition hover:border-slate-300 focus:border-brand focus:ring-2 focus:ring-brand/20"
                >
                  <option value="newest">Sort: Newest</option>
                  <option value="highest">Sort: Highest</option>
                  <option value="lowest">Sort: Lowest</option>
                </select>
                <ChevronDown
                  size={15}
                  aria-hidden="true"
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
              </div>
            </div>
          </div>

          {reviewsQuery.isLoading ? (
            <div className="space-y-3">
              <div className="h-32 animate-pulse rounded-xl border border-slate-200 bg-white" />
              <div className="h-32 animate-pulse rounded-xl border border-slate-200 bg-white" />
            </div>
          ) : reviewsQuery.isError ? (
            <ErrorState
              message="Failed to load reviews."
              onRetry={() => void reviewsQuery.refetch()}
            />
          ) : reviews.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
              <EmptyState
                title="No reviews yet"
                description="No reviews yet. Be the first to review this album."
              />
            </div>
          ) : (
            <div className="space-y-3">
              {reviews.map((review) => (
                <ReviewCard
                  key={review.id}
                  review={review}
                  currentUserId={user?.id}
                  likePending={likeMutation.isPending}
                  onLike={handleLikeReview}
                  onOpenComments={handleOpenComments}
                  onOpenReport={handleOpenReport}
                />
              ))}

              {!showAllReviews && reviewMeta && reviewMeta.total > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  {reviewMeta.total > reviews.length ? (
                    <button
                      type="button"
                      onClick={() => setShowAllReviews(true)}
                      className="text-sm font-medium text-slate-600 hover:text-navy-900"
                    >
                      Expand preview ({reviewMeta.total})
                    </button>
                  ) : (
                    <span />
                  )}
                  <Link
                    to={`/albums/${album.id}/reviews`}
                    className="text-sm font-semibold text-brand hover:text-brand-dark hover:underline"
                  >
                    See all reviews →
                  </Link>
                </div>
              )}

              {showAllReviews && reviewMeta && (
                <Pagination
                  page={reviewMeta.page}
                  totalPages={reviewMeta.totalPages}
                  onPageChange={setReviewPage}
                />
              )}
            </div>
          )}
        </section>
      </div>

      {/* 4 Modals */}
      <LoginPromptDialog
        open={Boolean(loginPromptTitle)}
        onOpenChange={(open) => !open && setLoginPromptTitle(null)}
        title={loginPromptTitle ?? "Log in to continue"}
      />

      <AddToCollectionModal
        open={collectionModalOpen}
        onOpenChange={setCollectionModalOpen}
        album={album}
        existingItem={libraryStatus?.collectionItem ?? null}
      />

      <ReviewCommentsModal
        albumId={album.id}
        review={commentReview}
        onClose={() => setCommentReview(null)}
        onRequireLogin={() => {
          setCommentReview(null);
          setLoginPromptTitle("Log in to comment on reviews");
        }}
      />

      <ReportReviewModal
        review={reportReview}
        onClose={() => setReportReview(null)}
      />
    </div>
  );
}