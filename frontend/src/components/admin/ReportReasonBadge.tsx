import type { ReportReasonCategory, ReportStatus } from "@/types/api";

const REASON_STYLE: Record<ReportReasonCategory, { label: string; cls: string }> = {
  spam: { label: "Spam", cls: "bg-amber-50 text-amber-700 border-amber-200" },
  harassment: { label: "Harassment", cls: "bg-red-50 text-red-700 border-red-200" },
  hate_speech: { label: "Hate Speech", cls: "bg-red-100 text-red-800 border-red-300" },
  spoiler: { label: "Spoiler", cls: "bg-purple-50 text-purple-700 border-purple-200" },
  inappropriate: { label: "Inappropriate", cls: "bg-orange-50 text-orange-700 border-orange-200" },
  other: { label: "Other", cls: "bg-slate-100 text-slate-700 border-slate-200" },
};

const REPORT_STATUS_STYLE: Record<ReportStatus, { label: string; cls: string }> = {
  open: { label: "Pending", cls: "bg-amber-50 text-amber-700 border-amber-200" },
  resolved: { label: "Resolved", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  dismissed: { label: "Dismissed", cls: "bg-red-50 text-red-700 border-red-200" },
};

export function ReportReasonBadge({ reason }: { reason: ReportReasonCategory }) {
  const cfg = REASON_STYLE[reason] ?? REASON_STYLE.other;
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cfg.cls}`}>
      {cfg.label}
    </span>
  );
}

export function ReportStatusBadge({ status }: { status: ReportStatus }) {
  const cfg = REPORT_STATUS_STYLE[status] ?? REPORT_STATUS_STYLE.open;
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cfg.cls}`}>
      {cfg.label}
    </span>
  );
}