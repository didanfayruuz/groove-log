import { AlertTriangle } from "lucide-react";

export default function HiddenReviewBanner() {
  return (
    <div
      role="status"
      className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900"
    >
      <AlertTriangle size={18} className="mt-0.5 shrink-0 text-amber-600" />
      <p>
        Your review was hidden by a moderator. You can no longer edit it, but
        you can still delete it.
      </p>
    </div>
  );
}