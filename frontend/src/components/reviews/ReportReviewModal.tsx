import { useEffect, useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { Star, X } from "lucide-react";
import { toast } from "sonner";
import { ApiError, communityApi } from "@/services/api";
import type { ReportReasonCategory, Review } from "@/types/api";

interface ReportReviewModalProps {
  review: Review | null;
  onClose: () => void;
}

const REPORT_REASONS: { value: ReportReasonCategory; label: string }[] = [
  { value: "spam", label: "Spam / promo" },
  { value: "inappropriate", label: "Inappropriate content" },
  { value: "harassment", label: "Abuse or harassment" },
  { value: "hate_speech", label: "Hate speech" },
  { value: "spoiler", label: "Spoiler" },
  { value: "other", label: "Other" },
];

export default function ReportReviewModal({ review, onClose }: ReportReviewModalProps) {
  const [reasonCategory, setReasonCategory] = useState<ReportReasonCategory>("spam");
  const [details, setDetails] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!review) return;
    setReasonCategory("spam");
    setDetails("");
    setError(null);
  }, [review]);

  useEffect(() => {
    if (!review) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [review, onClose]);

  const reportMutation = useMutation({
    mutationFn: () =>
      communityApi.reportReview(review!.id, {
        reasonCategory,
        details: details.trim() ? details.trim() : undefined,
      }),
    onSuccess: () => {
      toast.success("Report submitted. Thank you for helping keep GrooveLog safe.");
      onClose();
    },
    onError: (err) => {
      setError(err instanceof ApiError ? err.message : "Failed to submit report.");
    },
  });

  if (!review) return null;

  const author = review.author ?? review.user;
  const authorName = author?.displayName || author?.username || "Member";

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (reasonCategory === "other" && !details.trim()) {
      setError('Please provide details when selecting "Other".');
      return;
    }
    if (details.trim().length > 500) {
      setError("Details must be 500 characters or less.");
      return;
    }

    reportMutation.mutate();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-start justify-between border-b border-gray-200 px-5 py-4">
          <div>
            <h2 id="report-modal-title" className="text-base font-bold text-navy-950">
              Report this review
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Tell moderators what is wrong. Reports are reviewed before any action is taken.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close report modal"
            className="rounded-lg p-1 text-slate-400 transition hover:bg-gray-100 hover:text-navy-900"
          >
            <X size={18} />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <aside className="rounded-xl border border-gray-200 bg-gray-50 p-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-navy-950">
              <span>{authorName}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-0.5 text-amber-600">
                <Star size={12} className="fill-amber-400 text-amber-400" aria-hidden="true" />
                {review.rating.toFixed(1)}
              </span>
            </div>
            {review.body && (
              <p className="mt-1 line-clamp-2 text-xs text-slate-600">{review.body}</p>
            )}
          </aside>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
            >
              {error}
            </div>
          )}

          <fieldset className="space-y-2">
            <legend className="text-xs font-semibold text-navy-950">Reason (required)</legend>
            <div className="space-y-1.5">
              {REPORT_REASONS.map((option) => {
                const selected = reasonCategory === option.value;
                return (
                  <label
                    key={option.value}
                    className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-sm transition ${selected
                      ? "border-brand bg-brand/5 font-medium text-navy-950"
                      : "border-gray-200 bg-white text-slate-700 hover:border-gray-300"
                      }`}
                  >
                    <input
                      type="radio"
                      name="reasonCategory"
                      value={option.value}
                      checked={selected}
                      onChange={() => setReasonCategory(option.value)}
                      className="h-4 w-4 accent-brand"
                    />
                    <span>{option.label}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="space-y-1.5">
            <label htmlFor="report-details" className="block text-xs font-semibold text-navy-950">
              {reasonCategory === "other" ? 'Details (required for "Other")' : "Details (optional)"}
            </label>
            <textarea
              id="report-details"
              rows={3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              maxLength={500}
              placeholder="Add context for the moderator..."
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
              disabled={reportMutation.isPending}
              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
            >
              {reportMutation.isPending ? "Submitting..." : "Submit report"}
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}
