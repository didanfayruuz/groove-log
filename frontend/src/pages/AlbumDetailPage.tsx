import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";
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
        <div className="rounded-xl border border-gray-300 bg-white p-10 text-center shadow-sm">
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
    // TODO K-4: hubungkan ke form/modal write review modul K-4
    if (onWriteReview) {
      onWriteReview();
      return;
    }
    toast.info("Review form coming soon");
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
    <div className="space-y-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-sm text-slate-600">
        <Link to="/catalog" className="hover:text-brand">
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
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-navy-900">Reviews</h2>
            <select
              value={reviewSort}
              onChange={(e) => {
                setReviewSort(
                  e.target.value as NonNullable<ReviewListParams["sort"]>
                );
                setReviewPage(1);
              }}
              aria-label="Sort reviews"
              className="h-9 rounded-lg border border-gray-300 bg-white px-3 text-sm text-navy-900 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
            >
              <option value="newest">Sort: Newest</option>
              <option value="highest">Sort: Highest</option>
              <option value="lowest">Sort: Lowest</option>
            </select>
          </div>

          {reviewsQuery.isLoading ? (
            <div className="space-y-3">
              <div className="h-32 animate-pulse rounded-xl border border-gray-300 bg-white" />
              <div className="h-32 animate-pulse rounded-xl border border-gray-300 bg-white" />
            </div>
          ) : reviewsQuery.isError ? (
            <ErrorState
              message="Failed to load reviews."
              onRetry={() => void reviewsQuery.refetch()}
            />
          ) : reviews.length === 0 ? (
            <div className="rounded-xl border border-gray-300 bg-white shadow-sm">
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

              {!showAllReviews &&
                reviewMeta &&
                reviewMeta.total > reviews.length && (
                  <div className="pt-1 text-right">
                    <button
                      type="button"
                      onClick={() => setShowAllReviews(true)}
                      className="text-sm font-semibold text-brand hover:text-brand-dark"
                    >
                      View all reviews →
                    </button>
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