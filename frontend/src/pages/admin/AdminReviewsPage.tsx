import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, Search } from "lucide-react";
import type { ReportReasonCategory, ReportStatus } from "@/types/api";
import type { AdminReviewStatus } from "@/features/admin/adminApi";
import { useAdminReports } from "@/features/admin/useAdminReports";
import { useAdminReviews } from "@/features/admin/useAdminReviews";
import Pagination from "@/components/shared/Pagination";
import { EmptyState, ErrorState } from "@/components/shared/States";
import {
  ReportReasonBadge,
  ReportStatusBadge,
} from "@/components/admin/ReportReasonBadge";
import AdminReviewRow from "@/components/admin/AdminReviewRow";
import { AdminTableSkeleton } from "@/components/admin/AdminFeedbackPrimitives";

type SubView = "reports" | "all_reviews";

const REPORT_STATUS_CHIPS: { label: string; value: ReportStatus | "all" }[] = [
  { label: "All", value: "all" },
  { label: "Pending", value: "open" },
  { label: "Resolved", value: "resolved" },
  { label: "Dismissed", value: "dismissed" },
];

export default function AdminReviewsPage() {
  const [subView, setSubView] = useState<SubView>("reports");

  // State antrean reports (prioritas desain utama)
  const [reportSearch, setReportSearch] = useState("");
  const [reportStatus, setReportStatus] = useState<ReportStatus | "all">("open");
  const [reasonCategory, setReasonCategory] = useState<ReportReasonCategory | "all">("all");
  const [reportPage, setReportPage] = useState(1);

  // State daftar semua review publik
  const [reviewSearch, setReviewSearch] = useState("");
  const [reviewStatus, setReviewStatus] = useState<AdminReviewStatus | "all">("all");
  const [reviewPage, setReviewPage] = useState(1);

  const reportsQuery = useAdminReports(
    {
      page: reportPage,
      limit: 15,
      status: reportStatus,
      reasonCategory: reasonCategory === "all" ? undefined : reasonCategory,
    },
    subView === "reports"
  );

  const reviewsQuery = useAdminReviews({
    page: reviewPage,
    limit: 15,
    q: reviewSearch.trim() || undefined,
    status: reviewStatus === "all" ? undefined : reviewStatus,
    sort: "newest",
  });

  // Backend GET /api/admin/reports belum menerima param `q`, lakukan filter cepat pada halaman aktif
  const filteredReports = useMemo(() => {
    const raw = reportsQuery.data?.data ?? [];
    const term = reportSearch.trim().toLowerCase();
    if (!term) return raw;
    return raw.filter((rpt) => {
      const shortId = `#rpt-${rpt.id.slice(0, 6)}`.toLowerCase();
      return (
        rpt.id.toLowerCase().includes(term) ||
        shortId.includes(term) ||
        rpt.review?.author.username.toLowerCase().includes(term) ||
        rpt.reporter?.username.toLowerCase().includes(term) ||
        rpt.review?.album.title.toLowerCase().includes(term)
      );
    });
  }, [reportsQuery.data?.data, reportSearch]);

  const reportMeta = reportsQuery.data?.meta;
  const reviewMeta = reviewsQuery.data?.meta;

  return (
    <div className="space-y-6">
      {/* Header + Segmented Control */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Reviews & Reports</h1>
          <p className="mt-1 text-sm text-slate-600">
            Tinjau antrean review yang dilaporkan atau moderasi ulasan publik.
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-gray-200 bg-white p-1 shadow-xs">
          <button
            type="button"
            onClick={() => setSubView("reports")}
            className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition ${
              subView === "reports"
                ? "bg-navy-900 text-white"
                : "text-slate-600 hover:text-navy-900"
            }`}
          >
            Reported Queue
          </button>
          <button
            type="button"
            onClick={() => setSubView("all_reviews")}
            className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition ${
              subView === "all_reviews"
                ? "bg-navy-900 text-white"
                : "text-slate-600 hover:text-navy-900"
            }`}
          >
            Semua Review
          </button>
        </div>
      </div>

      {subView === "reports" ? (
        <>
          {/* Filter Bar Reports */}
          <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="relative flex-1 lg:max-w-md">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={reportSearch}
                  onChange={(e) => setReportSearch(e.target.value)}
                  placeholder="Cari ID report, username, atau album..."
                  className="h-10 w-full rounded-lg border border-gray-200 bg-white pl-9 pr-3 text-sm text-navy-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <select
                    aria-label="Filter alasan report"
                    value={reasonCategory}
                    onChange={(e) => {
                      setReasonCategory(e.target.value as ReportReasonCategory | "all");
                      setReportPage(1);
                    }}
                    className="h-8 cursor-pointer appearance-none rounded-lg border border-gray-200 bg-white pl-3.5 pr-9 text-xs font-semibold text-navy-900 outline-none focus:border-amber-500"
                  >
                    <option value="all">Semua Alasan</option>
                    <option value="spam">Spam</option>
                    <option value="harassment">Harassment</option>
                    <option value="hate_speech">Hate Speech</option>
                    <option value="spoiler">Spoiler</option>
                    <option value="inappropriate">Inappropriate</option>
                    <option value="other">Other</option>
                  </select>
                  <ChevronDown
                    size={15}
                    aria-hidden="true"
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                </div>

                {REPORT_STATUS_CHIPS.map((chip) => {
                  const active = reportStatus === chip.value;
                  return (
                    <button
                      key={chip.value}
                      type="button"
                      onClick={() => {
                        setReportStatus(chip.value);
                        setReportPage(1);
                      }}
                      className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                        active
                          ? "border-amber-500 bg-amber-50 text-amber-700"
                          : "border-gray-200 bg-white text-slate-600 hover:bg-gray-50"
                      }`}
                    >
                      {chip.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Tabel Antrean Report */}
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xs">
            {reportsQuery.isLoading ? (
              <AdminTableSkeleton rows={6} cols={6} />
            ) : reportsQuery.isError ? (
              <ErrorState
                message="Gagal memuat daftar report."
                onRetry={() => reportsQuery.refetch()}
              />
            ) : filteredReports.length === 0 ? (
              <EmptyState
                title="Tidak ada report"
                description="Belum ada laporan yang cocok dengan filter saat ini."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-gray-100 bg-slate-50/70 text-xs font-semibold uppercase text-slate-500">
                    <tr>
                      <th className="px-5 py-3.5">Report ID</th>
                      <th className="px-4 py-3.5">Review</th>
                      <th className="px-4 py-3.5">Reason</th>
                      <th className="px-4 py-3.5">Reported by</th>
                      <th className="px-4 py-3.5">Status</th>
                      <th className="px-4 py-3.5">Date</th>
                      <th className="px-5 py-3.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredReports.map((rpt) => (
                      <tr key={rpt.id} className="hover:bg-slate-50/60">
                        <td className="px-5 py-3.5 font-mono text-xs font-semibold text-navy-900">
                          #RPT-{rpt.id.slice(0, 6).toUpperCase()}
                        </td>
                        <td className="max-w-sm px-4 py-3.5">
                          <p className="font-semibold text-navy-900">
                            @{rpt.review?.author.username ?? "unknown"}{" "}
                            <span className="font-normal text-slate-500">·</span>{" "}
                            {rpt.review?.album.title ?? "Album"}
                          </p>
                          <p className="mt-0.5 line-clamp-2 text-xs italic text-slate-600">
                            "{rpt.review?.body || "Rating tanpa teks"}"
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <ReportReasonBadge reason={rpt.reasonCategory} />
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-700">
                          <span className="font-semibold">
                            {rpt.openReportCountForReview}x
                          </span>{" "}
                          <span className="text-slate-500">
                            ({rpt.reporter ? `@${rpt.reporter.username}` : "anonim"})
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <ReportStatusBadge status={rpt.status} />
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-500">
                          {new Date(rpt.createdAt).toLocaleDateString("id-ID", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          {rpt.review ? (
                            <Link
                              to={`/admin/reviews/${rpt.review.id}?reportId=${rpt.id}`}
                              className="inline-flex rounded-md border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 hover:bg-amber-100"
                            >
                              Review
                            </Link>
                          ) : (
                            <span className="text-xs text-slate-400">Terhapus</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {reportMeta && reportMeta.totalPages > 1 && (
              <div className="border-t border-gray-100 px-5 py-3.5">
                <div className="[&>nav]:mt-0">
                  <Pagination
                    page={reportMeta.page}
                    totalPages={reportMeta.totalPages}
                    onPageChange={setReportPage}
                  />
                </div>
              </div>
            )}
          </div>
        </>
      ) : (
        <>
          {/* Filter Bar Semua Review */}
          <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1 sm:max-w-md">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={reviewSearch}
                  onChange={(e) => {
                    setReviewSearch(e.target.value);
                    setReviewPage(1);
                  }}
                  placeholder="Cari isi review, username, atau judul album..."
                  className="h-10 w-full rounded-lg border border-gray-200 bg-white pl-9 pr-3 text-sm text-navy-900 outline-none focus:border-amber-500"
                />
              </div>

              <div className="flex items-center gap-2">
                {(["all", "published", "hidden"] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => {
                      setReviewStatus(st);
                      setReviewPage(1);
                    }}
                    className={`rounded-full border px-3 py-1 text-xs font-semibold capitalize ${
                      reviewStatus === st
                        ? "border-amber-500 bg-amber-50 text-amber-700"
                        : "border-gray-200 bg-white text-slate-600 hover:bg-gray-50"
                    }`}
                  >
                    {st === "all" ? "All" : st}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xs">
            {reviewsQuery.isLoading ? (
              <AdminTableSkeleton rows={6} cols={5} />
            ) : reviewsQuery.isError ? (
              <ErrorState
                message="Gagal memuat daftar review."
                onRetry={() => reviewsQuery.refetch()}
              />
            ) : !reviewsQuery.data?.data.length ? (
              <EmptyState title="Belum ada review publik" />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-gray-100 bg-slate-50/70 text-xs font-semibold uppercase text-slate-500">
                    <tr>
                      <th className="px-5 py-3.5">Review</th>
                      <th className="px-4 py-3.5">Rating</th>
                      <th className="px-4 py-3.5">Status</th>
                      <th className="px-4 py-3.5">Date</th>
                      <th className="px-5 py-3.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {reviewsQuery.data.data.map((rev) => (
                      <AdminReviewRow key={rev.id} item={rev} />
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {reviewMeta && reviewMeta.totalPages > 1 && (
              <div className="border-t border-gray-100 px-5 py-3.5">
                <div className="[&>nav]:mt-0">
                  <Pagination
                    page={reviewMeta.page}
                    totalPages={reviewMeta.totalPages}
                    onPageChange={setReviewPage}
                  />
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}