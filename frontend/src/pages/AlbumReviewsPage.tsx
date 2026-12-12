import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ChevronDown, Info, PenLine, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ApiError } from "@/services/api";
import AlbumCover from "@/components/shared/AlbumCover";
import Pagination from "@/components/shared/Pagination";
import { EmptyState, ErrorState } from "@/components/shared/States";
import LoginPromptDialog from "@/components/shared/LoginPromptDialog";
import AlbumDetailSkeleton from "@/components/album/AlbumDetailSkeleton";
import RatingSummaryCard from "@/components/reviews/RatingSummaryCard";
import ReviewCard from "@/components/reviews/ReviewCard";
import ReviewCommentsModal from "@/components/reviews/ReviewCommentsModal";
import ReportReviewModal from "@/components/reviews/ReportReviewModal";
import {
  useAlbumDetail,
  useAlbumReviews,
  useMyReview,
  useToggleReviewLike,
} from "@/hooks/useAlbumDetail";
import type { Review, ReviewListParams } from "@/types/api";

const RATING_FILTER_OPTIONS = [
  { value: "", label: "All Ratings" },
  { value: "5", label: "5★ (4.5 – 5.0)" },
  { value: "4", label: "4★ (3.5 – 4.0)" },
  { value: "3", label: "3★ (2.5 – 3.0)" },
  { value: "2", label: "2★ (1.5 – 2.0)" },
  { value: "1", label: "1★ (0.5 – 1.0)" },
] as const;

export default function AlbumReviewsPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [reviewSort, setReviewSort] =
    useState<NonNullable<ReviewListParams["sort"]>>("newest");
  const [ratingFilter, setRatingFilter] = useState<string>("");
  const [page, setPage] = useState<number>(1);

  const [loginPromptTitle, setLoginPromptTitle] = useState<string | null>(null);
  const [commentReview, setCommentReview] = useState<Review | null>(null);
  const [reportReview, setReportReview] = useState<Review | null>(null);

  const {
    data: album,
    isLoading,
    isError,
    error,
    refetch,
  } = useAlbumDetail(id);

  const reviewsQuery = useAlbumReviews(id, {
    sort: reviewSort,
    rating: ratingFilter ? Number(ratingFilter) : undefined,
    page,
    limit: 10,
  });

  const myReviewQuery = useMyReview(id, Boolean(user));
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
          error instanceof Error ? error.message : "Failed to load album reviews."
        }
        onRetry={() => void refetch()}
      />
    );
  }

  if (!album) return null;

  const artistNames =
    album.artists.map((a) => a.name).join(", ") || "Unknown Artist";
  const reviews = reviewsQuery.data?.data ?? [];
  const reviewMeta = reviewsQuery.data?.meta;
  const hasOwnReview = Boolean(myReviewQuery.data);

  const handleWriteReview = () => {
    if (!user) {
      setLoginPromptTitle("Log in to write a review");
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
      {/* Top Bar: Back to album + Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={`/albums/${album.id}`}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-navy-900 shadow-xs transition hover:border-slate-300 hover:bg-slate-50"
        >
          <ArrowLeft size={16} />
          Back to album
        </Link>

        <nav className="flex items-center gap-2 text-sm text-slate-500">
          <Link to="/catalog" className="transition hover:text-brand">
            Catalog
          </Link>
          <span>/</span>
          <Link
            to={`/albums/${album.id}`}
            className="max-w-48 truncate transition hover:text-brand"
          >
            {album.title}
          </Link>
          <span>/</span>
          <span className="font-medium text-navy-900">All Reviews</span>
        </nav>
      </div>

      {/* Compact Album Banner */}
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center">
        <div className="flex min-w-0 items-center gap-4">
          <Link
            to={`/albums/${album.id}`}
            className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-slate-100 sm:h-20 sm:w-20"
          >
            <AlbumCover album={album} className="h-full w-full object-cover" />
          </Link>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand">
              Community Reviews
            </p>
            <Link
              to={`/albums/${album.id}`}
              className="mt-0.5 block truncate text-xl font-bold text-navy-950 hover:text-brand sm:text-2xl"
            >
              {album.title}
            </Link>
            <p className="truncate text-sm text-slate-500">
              {artistNames}
              {album.releaseYear ? ` · ${album.releaseYear}` : ""}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleWriteReview}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-navy-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-navy-800"
        >
          <PenLine size={16} />
          {hasOwnReview ? "Edit Your Review" : "Write a Review"}
        </button>
      </section>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Reviews List + Filters */}
        <section className="space-y-4 lg:col-span-8">
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center">
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-navy-900">All Reviews</h1>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                {reviewMeta?.total ?? album.reviewCount}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Rating Filter */}
              <div className="relative">
                <select
                  value={ratingFilter}
                  onChange={(e) => {
                    setRatingFilter(e.target.value);
                    setPage(1);
                  }}
                  aria-label="Filter reviews by rating"
                  className="h-9 cursor-pointer appearance-none rounded-lg border border-slate-200 bg-white pl-3.5 pr-9 text-sm font-medium text-navy-900 shadow-xs outline-none transition hover:border-slate-300 focus:border-brand focus:ring-2 focus:ring-brand/20"
                >
                  {RATING_FILTER_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={15}
                  aria-hidden="true"
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
              </div>

              {/* Sort Filter */}
              <div className="relative">
                <select
                  value={reviewSort}
                  onChange={(e) => {
                    setReviewSort(
                      e.target.value as NonNullable<ReviewListParams["sort"]>
                    );
                    setPage(1);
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

              {ratingFilter && (
                <button
                  type="button"
                  onClick={() => {
                    setRatingFilter("");
                    setPage(1);
                  }}
                  className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-navy-900"
                >
                  <X size={13} />
                  Clear
                </button>
              )}
            </div>
          </div>

          {reviewsQuery.isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-32 animate-pulse rounded-xl border border-slate-200 bg-white"
                />
              ))}
            </div>
          ) : reviewsQuery.isError ? (
            <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
              <ErrorState
                message="Failed to load reviews."
                onRetry={() => void reviewsQuery.refetch()}
              />
            </div>
          ) : reviews.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
              {ratingFilter ? (
                <EmptyState
                  title={`No ${ratingFilter}★ reviews found`}
                  description="Try selecting another star rating or clearing the rating filter."
                  actionLabel="Show all ratings"
                  onAction={() => {
                    setRatingFilter("");
                    setPage(1);
                  }}
                />
              ) : (
                <EmptyState
                  title="No reviews yet"
                  description="Be the first member to share your rating and thoughts on this album."
                  actionLabel={hasOwnReview ? "Edit Your Review" : "Write a Review"}
                  onAction={handleWriteReview}
                />
              )}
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

              {reviewMeta && reviewMeta.totalPages > 1 && (
                <div className="pt-2">
                  <Pagination
                    page={reviewMeta.page}
                    totalPages={reviewMeta.totalPages}
                    onPageChange={setPage}
                  />
                </div>
              )}
            </div>
          )}
        </section>

        {/* Right Sidebar: Rating Summary Histogram + About reviews */}
        <aside className="space-y-6 lg:col-span-4">
          <RatingSummaryCard
            averageRating={album.averageRating}
            reviewCount={album.reviewCount}
            ratingBreakdown={album.ratingBreakdown}
          />

          <section className="rounded-xl border border-gray-300 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2">
              <Info size={16} className="text-brand" />
              <h2 className="text-base font-bold text-navy-900">About reviews</h2>
            </div>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-600">
              <li>
                Ratings use half-star steps from <span className="font-semibold text-navy-900">0.5★</span> to{" "}
                <span className="font-semibold text-navy-900">5.0★</span>, grouped into 1★–5★ buckets in the histogram above.
              </li>
              <li>
                Each member can publish one review per album and update or delete it anytime.
              </li>
              <li>
                Reported reviews that violate community guidelines may be hidden by GrooveLog{" "}
                <span className="font-semibold text-navy-900">admins</span> and excluded from the public rating average.
              </li>
            </ul>
          </section>
        </aside>
      </div>

      {/* Modals */}
      <LoginPromptDialog
        open={Boolean(loginPromptTitle)}
        onOpenChange={(open) => !open && setLoginPromptTitle(null)}
        title={loginPromptTitle ?? "Log in to continue"}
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
