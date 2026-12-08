import { useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import StarRating from "@/components/shared/StarRating";
import FieldError from "@/components/shared/FieldError";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Visibility } from "@/types/api";

export interface ReviewFormValues {
  rating: number;
  body: string;
  visibility: Visibility;
}

interface ReviewFormProps {
  albumTitle: string;
  artistNames: string;
  isEditMode: boolean;
  isHidden: boolean;
  isSubmitting: boolean;
  initialValues: ReviewFormValues;
  serverFieldErrors?: { rating?: string; body?: string };
  textareaRef?: React.RefObject<HTMLTextAreaElement | null>;
  onSubmit: (values: ReviewFormValues) => void;
  onCancel: () => void;
}

export default function ReviewForm({
  albumTitle,
  artistNames,
  isEditMode,
  isHidden,
  isSubmitting,
  initialValues,
  serverFieldErrors,
  textareaRef,
  onSubmit,
  onCancel,
}: ReviewFormProps) {
  const [rating, setRating] = useState<number>(initialValues.rating);
  const [body, setBody] = useState<string>(initialValues.body);
  const [visibility, setVisibility] = useState<Visibility>(
    initialValues.visibility
  );
  const [ratingError, setRatingError] = useState<string>("");
  const [bodyError, setBodyError] = useState<string>("");
  const [discardDialogOpen, setDiscardDialogOpen] = useState<boolean>(false);

  const ratingGroupRef = useRef<HTMLDivElement>(null);
  const localTextareaRef = useRef<HTMLTextAreaElement>(null);
  const activeTextareaRef = textareaRef ?? localTextareaRef;

  const isDirty =
    rating !== initialValues.rating ||
    body !== initialValues.body ||
    visibility !== initialValues.visibility;

  const displayedRatingError = ratingError || serverFieldErrors?.rating || "";
  const displayedBodyError = bodyError || serverFieldErrors?.body || "";

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isHidden) return;

    let firstInvalid: "rating" | "body" | null = null;
    if (rating < 0.5) {
      setRatingError("Please select a rating.");
      firstInvalid = "rating";
    } else {
      setRatingError("");
    }

    if (body.length > 2000) {
      setBodyError("Review must be 2,000 characters or fewer.");
      if (!firstInvalid) firstInvalid = "body";
    } else {
      setBodyError("");
    }

    if (firstInvalid === "rating") {
      ratingGroupRef.current?.focus();
      return;
    }
    if (firstInvalid === "body") {
      activeTextareaRef.current?.focus();
      return;
    }

    onSubmit({ rating, body, visibility });
  };

  const handleCancelClick = () => {
    if (isDirty && !isHidden) {
      setDiscardDialogOpen(true);
      return;
    }
    onCancel();
  };

  const nearLimit = body.length >= 1800;
  const overLimit = body.length > 2000;

  return (
    <>
      <form
        onSubmit={handleFormSubmit}
        noValidate
        className="rounded-xl border border-gray-300 bg-white p-6 shadow-sm"
      >
        <h1 className="text-2xl font-bold text-navy-900">
          {isEditMode ? "Edit your review" : "Write a review"}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {albumTitle} — {artistNames}
        </p>

        {/* Rating Input */}
        <div className="mt-6">
          <label className="block text-sm font-semibold text-navy-900">
            Rating
          </label>
          <div
            ref={ratingGroupRef}
            tabIndex={-1}
            className={`mt-2 inline-flex items-center gap-3 rounded-lg p-1 outline-none ${
              displayedRatingError ? "ring-1 ring-red-500" : ""
            }`}
          >
            <StarRating
              value={rating}
              size={28}
              onChange={
                isHidden
                  ? undefined
                  : (val) => {
                      setRating(val);
                      if (ratingError) setRatingError("");
                    }
              }
            />
            <span className="text-base font-bold text-navy-900">
              {rating.toFixed(1)} / 5.0
            </span>
          </div>
          <FieldError message={displayedRatingError} />
        </div>

        {/* Review Body */}
        <div className="mt-5">
          <div className="relative">
            <textarea
              ref={activeTextareaRef}
              rows={6}
              disabled={isHidden || isSubmitting}
              value={body}
              onChange={(e) => {
                setBody(e.target.value);
                if (bodyError && e.target.value.length <= 2000) {
                  setBodyError("");
                }
              }}
              placeholder="Share your thoughts on this album..."
              className={`w-full rounded-lg border bg-white p-3.5 pb-8 text-sm text-navy-900 placeholder:text-slate-400 outline-none transition disabled:cursor-not-allowed disabled:bg-page ${
                displayedBodyError || overLimit
                  ? "border-red-500 focus:ring-2 focus:ring-red-200"
                  : "border-gray-300 focus:border-brand focus:ring-2 focus:ring-brand/20"
              }`}
            />
            <span
              className={`pointer-events-none absolute bottom-2.5 right-3 text-xs ${
                overLimit || nearLimit ? "font-semibold text-red-600" : "text-slate-600"
              }`}
            >
              {body.length.toLocaleString("en-US")} / 2,000
            </span>
          </div>
          <FieldError message={displayedBodyError} />
        </div>

        {/* Visibility Toggle */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-lg border border-gray-300 bg-page p-0.5">
            {(["public", "private"] as const).map((v) => {
              const active = visibility === v;
              return (
                <button
                  key={v}
                  type="button"
                  disabled={isHidden || isSubmitting}
                  onClick={() => setVisibility(v)}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold capitalize transition ${
                    active
                      ? "bg-white text-brand shadow-sm"
                      : "text-slate-600 hover:text-navy-900"
                  }`}
                >
                  {v}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-slate-600">
            Private reviews are only visible to you.
          </p>
        </div>

        <p className="mt-4 text-xs text-slate-600">
          Each member can have one active review per album. Submitting a new
          review will update your existing review.
        </p>

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={handleCancelClick}
            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-navy-900 hover:bg-page disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isHidden || isSubmitting}
            className="inline-flex items-center gap-2 rounded-lg bg-brand px-5 py-2 text-sm font-semibold text-white hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting && <Loader2 size={15} className="animate-spin" />}
            Save Review
          </button>
        </div>
      </form>

      <Dialog open={discardDialogOpen} onOpenChange={setDiscardDialogOpen}>
        <DialogContent className="sm:max-w-sm rounded-xl border border-gray-300 bg-white p-6 shadow-sm">
          <DialogHeader className="space-y-1.5 text-left">
            <DialogTitle className="text-lg font-bold text-navy-900">
              Discard changes?
            </DialogTitle>
            <DialogDescription className="text-sm text-slate-600">
              You have unsaved changes. Are you sure you want to leave?
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setDiscardDialogOpen(false)}
              className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-navy-900 hover:bg-page"
            >
              Keep editing
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
            >
              Discard
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}