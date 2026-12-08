import { useEffect, useState } from "react";
import { Loader2, Star } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ApiError } from "@/services/api";
import { useReportReview } from "@/hooks/useAlbumDetail";
import type { ReportReasonCategory, Review } from "@/types/api";

// Pemetaan eksplisit label desain ke enum API
const REASON_OPTIONS: { label: string; apiValue: ReportReasonCategory }[] = [
  { label: "Spam / promo", apiValue: "spam" },
  { label: "Off-topic", apiValue: "inappropriate" },
  { label: "Abuse or harassment", apiValue: "harassment" },
  { label: "Spoiler", apiValue: "spoiler" },
  { label: "Other", apiValue: "other" },
];

interface ReportReviewModalProps {
  review: Review | null;
  onClose: () => void;
  onReported?: (reviewId: string) => void;
}

export default function ReportReviewModal({
  review,
  onClose,
  onReported,
}: ReportReviewModalProps) {
  const [selectedLabel, setSelectedLabel] = useState<string>("Spam / promo");
  const [details, setDetails] = useState<string>("");
  const [detailsError, setDetailsError] = useState<string>("");

  const reportMutation = useReportReview(review?.id ?? "");

  useEffect(() => {
    if (review) {
      setSelectedLabel("Spam / promo");
      setDetails("");
      setDetailsError("");
    }
  }, [review]);

  const selectedOption =
    REASON_OPTIONS.find((r) => r.label === selectedLabel) ?? REASON_OPTIONS[0];
  const isOther = selectedOption.apiValue === "other";
  const writer = review?.author ?? review?.user;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!review) return;

    const trimmedDetails = details.trim();
    if (isOther && !trimmedDetails) {
      setDetailsError('Please provide details when selecting "Other".');
      return;
    }
    setDetailsError("");

    try {
      await reportMutation.mutateAsync({
        reasonCategory: selectedOption.apiValue,
        details: trimmedDetails || undefined,
      });
      toast.success("Report submitted. Thank you.");
      onReported?.(review.id);
      onClose();
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : "Failed to submit report. Please try again.";
      toast.error(msg);
    }
  };

  return (
    <Dialog open={Boolean(review)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg rounded-xl border border-gray-300 bg-white p-6 shadow-sm">
        <DialogHeader className="space-y-1 text-left">
          <DialogTitle className="text-xl font-bold text-navy-900">
            Report this review
          </DialogTitle>
          <DialogDescription className="text-sm text-slate-600">
            Tell moderators what is wrong. Reports are reviewed before any
            action is taken.
          </DialogDescription>
        </DialogHeader>

        {review && (
          <div className="rounded-lg border border-gray-200 bg-page p-3 text-sm">
            <div className="flex items-center gap-2 font-semibold text-navy-900">
              <span>{writer?.displayName || writer?.username || "Member"}</span>
              <span className="inline-flex items-center gap-1 text-gold">
                <Star size={13} className="fill-gold" />
                {review.rating.toFixed(1)}
              </span>
            </div>
            <p className="mt-1 line-clamp-2 text-slate-600">
              {review.body || "Rated without a written review"}
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-navy-900">
              Reason (required)
            </label>
            <div className="space-y-2">
              {REASON_OPTIONS.map((opt) => {
                const active = selectedLabel === opt.label;
                return (
                  <label
                    key={opt.label}
                    className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3.5 py-2.5 text-sm font-medium transition ${
                      active
                        ? "border-brand bg-emerald-50 text-brand-dark"
                        : "border-gray-300 bg-white text-navy-900 hover:bg-page"
                    }`}
                  >
                    <input
                      type="radio"
                      name="report-reason"
                      value={opt.label}
                      checked={active}
                      onChange={() => {
                        setSelectedLabel(opt.label);
                        setDetailsError("");
                      }}
                      className="accent-brand"
                    />
                    <span>{opt.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="report-details"
              className="block text-sm font-semibold text-navy-900"
            >
              Details {isOther ? '(required for "Other")' : "(optional)"}
            </label>
            <textarea
              id="report-details"
              rows={3}
              maxLength={500}
              value={details}
              onChange={(e) => {
                setDetails(e.target.value);
                if (detailsError) setDetailsError("");
              }}
              placeholder="Share additional context for moderators..."
              className="w-full rounded-lg border border-gray-300 bg-white p-3 text-sm text-navy-900 placeholder:text-slate-400 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
            />
            {detailsError && (
              <p className="text-xs font-medium text-red-600">{detailsError}</p>
            )}
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={reportMutation.isPending}
              className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-navy-900 hover:bg-page"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={reportMutation.isPending}
              className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
            >
              {reportMutation.isPending && (
                <Loader2 size={15} className="animate-spin" />
              )}
              Submit report
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}