import { useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { ApiError, reviewsApi } from "@/services/api";
import { ErrorState } from "@/components/shared/States";
import { Skeleton } from "@/components/ui/skeleton";
import { useAlbumDetail } from "@/hooks/useAlbumDetail";
import { useDeleteReview, useSaveReview } from "@/hooks/useReviewForm";
import ReviewForm, {
  type ReviewFormValues,
} from "@/components/reviews/ReviewForm";
import RatingSummaryCard from "@/components/reviews/RatingSummaryCard";
import YourReviewCard from "@/components/reviews/YourReviewCard";
import DeleteReviewDialog from "@/components/reviews/DeleteReviewDialog";
import HiddenReviewBanner from "@/components/reviews/HiddenReviewBanner";

interface ApiDetailItem {
  field?: string;
  message?: string;
}

export default function ReviewFormPage() {
  const { id: albumId = "" } = useParams();
  const navigate = useNavigate();
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [hiddenOverride, setHiddenOverride] = useState(false);
  const [serverFieldErrors, setServerFieldErrors] = useState<{
    rating?: string;
    body?: string;
  }>({});

  const albumQuery = useAlbumDetail(albumId);
  const myReviewQuery = useQuery({
    queryKey: ["my-review", albumId],
    queryFn: () => reviewsApi.mine(albumId),
    enabled: Boolean(albumId),
    retry: false,
  });

  const saveMutation = useSaveReview(albumId);
  const deleteMutation = useDeleteReview(albumId);

  if (albumQuery.isLoading || myReviewQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-4 w-64" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Skeleton className="h-96 rounded-xl lg:col-span-8" />
          <div className="space-y-4 lg:col-span-4">
            <Skeleton className="h-56 rounded-xl" />
            <Skeleton className="h-44 rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  if (albumQuery.isError) {
    if (albumQuery.error instanceof ApiError && albumQuery.error.status === 404) {
      return (
        <div className="rounded-xl border border-gray-300 bg-white p-10 text-center shadow-sm">
          <h1 className="text-2xl font-bold text-navy-900">Album not found</h1>
          <p className="mt-2 text-sm text-slate-600">
            The album you are trying to review could not be found.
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
        message="Failed to load album information."
        onRetry={() => void albumQuery.refetch()}
      />
    );
  }

  if (myReviewQuery.isError) {
    return (
      <ErrorState
        message="Failed to load your review status."
        onRetry={() => void myReviewQuery.refetch()}
      />
    );
  }

  const album = albumQuery.data;
  if (!album) return null;

  const existingReview = myReviewQuery.data ?? null;
  const isHidden =
    hiddenOverride || existingReview?.moderationStatus === "hidden";
  const artistNames =
    album.artists.map((a) => a.name).join(", ") || "Unknown Artist";

  const initialValues: ReviewFormValues = {
    rating: existingReview?.rating ?? 0,
    body: existingReview?.body ?? "",
    visibility: existingReview?.visibility ?? "public",
  };

  const handleSave = async (values: ReviewFormValues) => {
    setServerFieldErrors({});
    const trimmedBody = values.body.trim();

    try {
      await saveMutation.mutateAsync({
        existingReview,
        payload: {
          rating: values.rating,
          body: trimmedBody === "" ? null : trimmedBody,
          visibility: values.visibility,
        },
      });
      toast.success("Review saved");
      navigate(`/albums/${albumId}`);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === "REVIEW_EXISTS" || err.status === 409) {
          await myReviewQuery.refetch();
          toast.info("You already reviewed this album. Switched to edit mode.");
          return;
        }
        if (err.code === "REVIEW_HIDDEN") {
          setHiddenOverride(true);
          await myReviewQuery.refetch();
          return;
        }
        if (
          (err.status === 400 || err.status === 422) &&
          Array.isArray(err.details)
        ) {
          const nextErrors: { rating?: string; body?: string } = {};
          for (const d of err.details as ApiDetailItem[]) {
            if (d.field === "rating" && d.message) nextErrors.rating = d.message;
            if (d.field === "body" && d.message) nextErrors.body = d.message;
          }
          if (nextErrors.rating || nextErrors.body) {
            setServerFieldErrors(nextErrors);
            return;
          }
        }
        toast.error(err.message);
        return;
      }
      toast.error("Failed to save review. Please try again.");
    }
  };

  const handleDeleteConfirm = async () => {
    if (!existingReview) return;
    try {
      await deleteMutation.mutateAsync(existingReview.id);
      setDeleteDialogOpen(false);
      toast.success("Review deleted.");
      navigate(`/albums/${albumId}`);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Failed to delete review."
      );
    }
  };

  return (
    <div className="space-y-6">
      <nav className="flex items-center gap-2 text-sm text-slate-600">
        <Link to="/catalog" className="hover:text-brand">
          Catalog
        </Link>
        <span>/</span>
        <Link
          to={`/albums/${albumId}`}
          className="max-w-xs truncate hover:text-brand"
        >
          {album.title}
        </Link>
        <span>/</span>
        <span className="font-medium text-navy-900">Write a review</span>
      </nav>

      {isHidden && <HiddenReviewBanner />}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <ReviewForm
            key={existingReview?.id ?? "new"}
            albumTitle={album.title}
            artistNames={artistNames}
            isEditMode={Boolean(existingReview)}
            isHidden={isHidden}
            isSubmitting={saveMutation.isPending}
            initialValues={initialValues}
            serverFieldErrors={serverFieldErrors}
            textareaRef={textareaRef}
            onSubmit={(vals) => void handleSave(vals)}
            onCancel={() => navigate(`/albums/${albumId}`)}
          />
        </div>

        <aside className="space-y-6 lg:col-span-4">
          <RatingSummaryCard
            averageRating={album.averageRating}
            reviewCount={album.reviewCount}
            ratingBreakdown={album.ratingBreakdown}
          />

          {existingReview && (
            <YourReviewCard
              review={existingReview}
              isHidden={isHidden}
              onEditFocus={() => textareaRef.current?.focus()}
              onDeleteClick={() => setDeleteDialogOpen(true)}
            />
          )}
        </aside>
      </div>

      <DeleteReviewDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        isPending={deleteMutation.isPending}
        onConfirm={() => void handleDeleteConfirm()}
      />
    </div>
  );
}