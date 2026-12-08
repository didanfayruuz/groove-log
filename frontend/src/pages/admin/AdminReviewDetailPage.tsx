import { useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, ExternalLink, Loader2 } from "lucide-react";
import { toast } from "sonner";
import UserAvatar from "@/components/shared/UserAvatar";
import StarRating from "@/components/shared/StarRating";
import AlbumCover from "@/components/shared/AlbumCover";
import { ErrorState } from "@/components/shared/States";
import { Skeleton } from "@/components/ui/skeleton";
import { extractApiErrorMessage } from "@/features/admin/adminApi";
import {
  useAdminReviewDetail,
  useHideReview,
  useRestoreReview,
} from "@/features/admin/useAdminReviews";
import {
  useAdminReports,
  useResolveReport,
} from "@/features/admin/useAdminReports";
import { useAdminPermissions } from "@/features/admin/useAdminMe";
import {
  ReportReasonBadge,
  ReportStatusBadge,
} from "@/components/admin/ReportReasonBadge";
import { AdminFieldError } from "@/components/admin/AdminFeedbackPrimitives";

export default function AdminReviewDetailPage() {
  const { id: reviewId } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const reportIdParam = searchParams.get("reportId");

  const { permissions } = useAdminPermissions();
  const reviewQuery = useAdminReviewDetail(reviewId);
  const reportsQuery = useAdminReports(
    { reviewId, status: "all", limit: 20 },
    Boolean(reviewId)
  );

  const resolveReportMutation = useResolveReport();
  const hideReviewMutation = useHideReview();
  const restoreReviewMutation = useRestoreReview();

  const [note, setNote] = useState("");
  const [noteError, setNoteError] = useState("");

  const review = reviewQuery.data;

  const activeReport = useMemo(() => {
    const reports = reportsQuery.data?.data ?? [];
    if (!reports.length) return null;
    if (reportIdParam) {
      const exact = reports.find((r) => r.id === reportIdParam);
      if (exact) return exact;
    }
    return reports.find((r) => r.status === "open") ?? reports[0];
  }, [reportsQuery.data?.data, reportIdParam]);

  const validateNote = (required: boolean) => {
    const trimmed = note.trim();
    if (required && (trimmed.length < 3 || trimmed.length > 500)) {
      setNoteError("Catatan moderasi wajib diisi antara 3–500 karakter.");
      return null;
    }
    if (!required && trimmed.length > 0 && trimmed.length < 3) {
      setNoteError("Catatan minimal 3 karakter jika diisi.");
      return null;
    }
    setNoteError("");
    return trimmed;
  };

  const handleHide = async () => {
    if (!review) return;
    const cleanNote = validateNote(true);
    if (!cleanNote) return;

    try {
      if (activeReport && activeReport.status === "open") {
        await resolveReportMutation.mutateAsync({
          id: activeReport.id,
          action: "hide_review",
          note: cleanNote,
        });
      } else {
        await hideReviewMutation.mutateAsync({ id: review.id, reason: cleanNote });
      }
      toast.success("Review berhasil disembunyikan dan dicatat di log.");
      setNote("");
    } catch (err) {
      toast.error(extractApiErrorMessage(err, "Gagal menyembunyikan review."));
    }
  };

  const handleDismissKeep = async () => {
    if (!activeReport || activeReport.status !== "open") return;
    const cleanNote = validateNote(true);
    if (!cleanNote) return;

    try {
      await resolveReportMutation.mutateAsync({
        id: activeReport.id,
        action: "dismiss",
        note: cleanNote,
      });
      toast.success("Laporan di-dismiss (review tetap dipertahankan).");
      setNote("");
    } catch (err) {
      toast.error(extractApiErrorMessage(err, "Gagal memproses dismiss."));
    }
  };

  const handleRestore = async () => {
    if (!review) return;
    const cleanNote = validateNote(true);
    if (!cleanNote) return;

    try {
      await restoreReviewMutation.mutateAsync({ id: review.id, reason: cleanNote });
      toast.success("Review berhasil dipulihkan ke publik.");
      setNote("");
    } catch (err) {
      toast.error(extractApiErrorMessage(err, "Gagal memulihkan review."));
    }
  };

  if (reviewQuery.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Skeleton className="h-72 rounded-xl lg:col-span-2" />
          <Skeleton className="h-72 rounded-xl" />
        </div>
      </div>
    );
  }

  if (reviewQuery.isError || !review) {
    return (
      <div className="space-y-4">
        <Link
          to="/admin/reviews"
          className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm font-semibold text-navy-900 hover:bg-gray-50"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Kembali</span>
        </Link>
        <div className="rounded-xl border border-gray-200 bg-white">
          <ErrorState
            message="Detail review tidak ditemukan atau gagal dimuat."
            onRetry={() => reviewQuery.refetch()}
          />
        </div>
      </div>
    );
  }

  const isBusy =
    resolveReportMutation.isPending ||
    hideReviewMutation.isPending ||
    restoreReviewMutation.isPending;

  const hasOpenReport = activeReport?.status === "open";

  return (
    <div className="space-y-6">
      {/* Top bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to="/admin/reviews"
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm font-semibold text-navy-900 hover:bg-gray-50"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Kembali</span>
          </Link>
          <div>
            <h1 className="text-xl font-bold text-navy-900">
              {activeReport
                ? `Review Report #RPT-${activeReport.id.slice(0, 6).toUpperCase()}`
                : "Detail Moderasi Review"}
            </h1>
            <p className="text-xs text-slate-500">ID Review: {review.id}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {activeReport ? (
            <ReportStatusBadge status={activeReport.status} />
          ) : (
            <span
              className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${
                review.moderationStatus === "hidden"
                  ? "border-red-200 bg-red-50 text-red-700"
                  : "border-emerald-200 bg-emerald-50 text-emerald-700"
              }`}
            >
              {review.moderationStatus === "hidden" ? "Hidden" : "Published"}
            </span>
          )}
        </div>
      </div>

      {/* Layout 2 Kolom */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Kiri: Reported Review + Report Info */}
        <div className="space-y-6 lg:col-span-2">
          <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between gap-3 border-b border-gray-100 pb-4">
              <div className="flex items-center gap-3">
                <UserAvatar
                  username={review.author.username}
                  displayName={review.author.displayName}
                  avatarUrl={review.author.avatarUrl}
                  size="md"
                />
                <div>
                  <p className="font-semibold text-navy-900">
                    {review.author.displayName || review.author.username}{" "}
                    <span className="font-normal text-slate-500">
                      @{review.author.username}
                    </span>
                  </p>
                  <div className="mt-0.5 flex items-center gap-2">
                    <StarRating value={review.rating} size={15} />
                    <span className="text-xs font-semibold text-navy-900">
                      {review.rating.toFixed(1)}
                    </span>
                  </div>
                </div>
              </div>

              <span
                className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                  review.moderationStatus === "hidden"
                    ? "border-red-200 bg-red-50 text-red-700"
                    : "border-emerald-200 bg-emerald-50 text-emerald-700"
                }`}
              >
                Review: {review.moderationStatus}
              </span>
            </div>

            {/* Info Album */}
            <div className="mt-4 flex items-center justify-between gap-4 rounded-lg border border-gray-200 bg-[#F5F6FA] p-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-md bg-gray-200">
                  <AlbumCover
                    album={{
                      title: review.album.title,
                      coverUrl: review.album.coverUrl,
                      fallbackCoverUrl: null,
                    }}
                    className="h-full w-full object-cover"
                    iconSize={20}
                  />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-navy-900">
                    {review.album.title}
                  </p>
                  <p className="truncate text-xs text-slate-600">
                    {review.album.artists.map((a) => a.name).join(", ") || "Unknown Artist"}
                    {review.album.releaseYear ? ` (${review.album.releaseYear})` : ""}
                  </p>
                </div>
              </div>

              <Link
                to={`/albums/${review.album.id}`}
                className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-amber-600 hover:text-amber-700"
              >
                <span>Lihat di katalog</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>

            {/* Isi Review */}
            <div className="mt-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Isi Review
              </p>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-navy-900">
                {review.body || "User hanya memberikan rating tanpa teks ulasan."}
              </p>
            </div>
          </section>

          <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs">
            <h2 className="text-base font-bold text-navy-900">Report info</h2>
            {activeReport ? (
              <dl className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-medium text-slate-500">Reason</dt>
                  <dd className="mt-1">
                    <ReportReasonBadge reason={activeReport.reasonCategory} />
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Reported by</dt>
                  <dd className="mt-1 font-medium text-navy-900">
                    {activeReport.reporter
                      ? `@${activeReport.reporter.username}`
                      : "Anonim"}{" "}
                    ({activeReport.openReportCountForReview} laporan terbuka)
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Reported at</dt>
                  <dd className="mt-1 text-navy-900">
                    {new Date(activeReport.createdAt).toLocaleString("id-ID")}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Prior actions</dt>
                  <dd className="mt-1 text-navy-900">
                    {review.moderationHistory.length} tindakan sebelumnya
                  </dd>
                </div>
                {activeReport.details && (
                  <div className="sm:col-span-2">
                    <dt className="text-xs font-medium text-slate-500">Detail Pelapor</dt>
                    <dd className="mt-1 rounded-lg bg-slate-50 p-3 text-slate-700">
                      {activeReport.details}
                    </dd>
                  </div>
                )}
              </dl>
            ) : (
              <p className="mt-3 text-sm text-slate-500">
                Tidak ada laporan pengguna untuk review ini. Anda tetap dapat melakukan
                tindakan moderasi langsung di panel kanan.
              </p>
            )}
          </section>
        </div>

        {/* Kanan: Moderation Action + Report History */}
        <div className="space-y-6">
          <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs">
            <h2 className="text-base font-bold text-navy-900">Moderation action</h2>
            <p className="mt-1 text-xs text-slate-500">
              Catatan wajib diisi (3–500 karakter) sebagai alasan di audit log.
            </p>

            <div className="mt-4">
              <label
                htmlFor="mod-note"
                className="mb-1.5 block text-xs font-semibold uppercase text-slate-500"
              >
                Catatan / Alasan Moderasi
              </label>
              <textarea
                id="mod-note"
                rows={4}
                maxLength={500}
                value={note}
                onChange={(e) => {
                  setNote(e.target.value);
                  if (noteError) setNoteError("");
                }}
                placeholder="Contoh: Mengandung spam link atau ujaran kebencian..."
                className={`w-full rounded-lg border p-3 text-sm outline-none focus:ring-2 ${
                  noteError
                    ? "border-red-500 focus:ring-red-200"
                    : "border-gray-200 focus:border-amber-500 focus:ring-amber-500/20"
                }`}
              />
              <AdminFieldError message={noteError} />
            </div>

            <div className="mt-4 flex flex-col gap-2.5">
              {review.moderationStatus === "published" && (
                <button
                  type="button"
                  disabled={isBusy || !permissions.canHideReviews}
                  onClick={handleHide}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isBusy && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>Hide review</span>
                </button>
              )}

              {hasOpenReport && (
                <button
                  type="button"
                  disabled={isBusy || !permissions.canManageReports}
                  onClick={handleDismissKeep}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span>Keep (Dismiss report)</span>
                </button>
              )}

              {review.moderationStatus === "hidden" && (
                <button
                  type="button"
                  disabled={isBusy || !permissions.canHideReviews}
                  onClick={handleRestore}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-gray-300 bg-slate-100 px-4 py-2.5 text-sm font-semibold text-navy-900 hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span>Restore review</span>
                </button>
              )}
            </div>
          </section>

          <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs">
            <h2 className="text-base font-bold text-navy-900">Report history</h2>
            {review.moderationHistory.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">
                Belum ada riwayat moderasi pada review ini.
              </p>
            ) : (
              <ol className="mt-4 space-y-4 border-l-2 border-gray-100 pl-4">
                {review.moderationHistory.map((h) => {
                  const isHide = h.action === "review.hide";
                  return (
                    <li key={h.id} className="relative">
                      <span
                        className={`absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full ${
                          isHide ? "bg-red-500" : "bg-emerald-500"
                        }`}
                      />
                      <p className="text-xs font-semibold text-navy-900">
                        {h.action} oleh @{h.actor.username}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-600">{h.reason}</p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {new Date(h.createdAt).toLocaleString("id-ID")}
                      </p>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}