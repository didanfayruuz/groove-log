import { useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  Calendar,
  ChevronDown,
  Disc3,
  Download,
  MessageSquare,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { useAdminStats } from "@/features/admin/useAdminStats";
import { useAdminReports } from "@/features/admin/useAdminReports";
import { useAdminLogs } from "@/features/admin/useAdminLogs";
import StatCard from "@/components/admin/StatCard";
import ModerationLogList from "@/components/admin/ModerationLogList";
import {
  ReportReasonBadge,
  ReportStatusBadge,
} from "@/components/admin/ReportReasonBadge";
import { AdminTableSkeleton } from "@/components/admin/AdminFeedbackPrimitives";
import { downloadCsv } from "@/features/admin/csvExport";
import { EmptyState, ErrorState } from "@/components/shared/States";
import { Skeleton } from "@/components/ui/skeleton";

export default function AdminDashboardPage() {
  const [dateRange, setDateRange] = useState("7d");
  const statsQuery = useAdminStats();
  const reportsQuery = useAdminReports({ page: 1, limit: 5, status: "open" });
  const logsQuery = useAdminLogs({ page: 1, limit: 5 });

  const stats = statsQuery.data;
  const openReportsCount =
    stats?.openReports ?? stats?.moderation?.openReports ?? stats?.reports?.open ?? 0;

  const handleDownloadReport = () => {
    if (!stats) return;
    downloadCsv(
      `groovelog-admin-summary-${dateRange}.csv`,
      ["Metric", "Value"],
      [
        ["Total Users", stats.users.total],
        ["Active Users", stats.users.active],
        ["Suspended Users", stats.users.suspended],
        ["Banned Users", stats.users.banned],
        ["Total Albums", stats.catalog.albums],
        ["Total Reviews", stats.reviews.total],
        ["Open Reports", openReportsCount],
        ["Moderation Actions (7d)", stats.moderation.actionsLast7Days],
      ]
    );
    toast.success("Ringkasan laporan berhasil diunduh.");
  };

  return (
    <div className="space-y-6">
      {/* Header Dashboard */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Dashboard Admin</h1>
          <p className="mt-1 text-sm text-slate-600">
            Ringkasan platform GrooveLog, antrean laporan, dan aktivitas moderasi terbaru.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative inline-flex items-center rounded-lg border border-gray-200 bg-white text-sm text-navy-900 shadow-xs">
            <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <select
              aria-label="Rentang waktu"
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="h-9 cursor-pointer appearance-none rounded-lg bg-transparent pl-9 pr-9 text-sm font-medium text-navy-900 outline-none focus:ring-2 focus:ring-amber-500/20"
            >
              <option value="7d">7 hari terakhir</option>
              <option value="30d">30 hari terakhir</option>
              <option value="all">Semua waktu</option>
            </select>
            <ChevronDown
              size={14}
              aria-hidden="true"
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
          </div>

          <button
            type="button"
            onClick={handleDownloadReport}
            disabled={!stats}
            className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-amber-600 disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            <span>Unduh laporan</span>
          </button>
        </div>
      </div>

      {/* 4 Stat Cards */}
      {statsQuery.isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32 w-full rounded-xl" />
          ))}
        </div>
      ) : statsQuery.isError ? (
        <div className="rounded-xl border border-gray-200 bg-white">
          <ErrorState
            message="Gagal memuat statistik dashboard."
            onRetry={() => statsQuery.refetch()}
          />
        </div>
      ) : stats ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Total Users"
            value={stats.users.total}
            badgeText={`+${dateRange === "30d" ? stats.users.newLast30Days : stats.users.newLast7Days} ${dateRange === "30d" ? "30 hari" : "minggu ini"}`}
            badgeTone="emerald"
            icon={Users}
          />
          <StatCard
            title="Total Albums"
            value={stats.catalog.albums}
            badgeText={`${stats.catalog.collections} koleksi`}
            badgeTone="slate"
            icon={Disc3}
          />
          <StatCard
            title="Total Reviews"
            value={stats.reviews.total}
            badgeText={`${stats.reviews.published} publik`}
            badgeTone="emerald"
            icon={MessageSquare}
          />
          <StatCard
            title="Open Reports"
            value={openReportsCount}
            badgeText={openReportsCount > 0 ? "Perlu ditinjau" : "Semua aman"}
            badgeTone={openReportsCount > 0 ? "red" : "emerald"}
            icon={AlertTriangle}
          />
        </div>
      ) : null}

      {/* Grid Bawah: Kiri Reported Reviews, Kanan Account Status + Moderation Log */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Card Reported Reviews (5 baris max) */}
        <section className="rounded-xl border border-gray-200 bg-white shadow-xs lg:col-span-2">
          <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
            <div>
              <h2 className="text-base font-bold text-navy-900">Reported reviews</h2>
              <p className="text-xs text-slate-500">
                Antrean laporan terbaru yang menunggu tindakan admin
              </p>
            </div>
            <Link
              to="/admin/reviews"
              className="text-sm font-semibold text-amber-600 hover:text-amber-700"
            >
              Lihat semua
            </Link>
          </div>

          {reportsQuery.isLoading ? (
            <AdminTableSkeleton rows={5} cols={4} />
          ) : reportsQuery.isError ? (
            <ErrorState
              message="Gagal memuat laporan review."
              onRetry={() => reportsQuery.refetch()}
            />
          ) : !reportsQuery.data?.data.length ? (
            <EmptyState
              title="Tidak ada report pending"
              description="Semua laporan review sudah ditangani."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-gray-100 bg-slate-50/70 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Review & Pelapor</th>
                    <th className="px-4 py-3">Alasan</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {reportsQuery.data.data.map((rpt) => (
                    <tr key={rpt.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3">
                        <p className="font-semibold text-navy-900">
                          {rpt.review?.album.title ?? "Album tidak tersedia"}
                        </p>
                        <p className="line-clamp-1 text-xs text-slate-500">
                          oleh @{rpt.review?.author.username ?? "unknown"} · dilaporkan{" "}
                          {rpt.reporter ? `@${rpt.reporter.username}` : "anonim"}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <ReportReasonBadge reason={rpt.reasonCategory} />
                      </td>
                      <td className="px-4 py-3">
                        <ReportStatusBadge status={rpt.status} />
                      </td>
                      <td className="px-5 py-3 text-right">
                        {rpt.review ? (
                          <Link
                            to={`/admin/reviews/${rpt.review.id}?reportId=${rpt.id}`}
                            className="inline-flex rounded-md border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 hover:bg-amber-100"
                          >
                            Review
                          </Link>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Kolom Kanan: Account Status + Moderation Log Preview */}
        <div className="space-y-6">
          <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs">
            <h2 className="text-base font-bold text-navy-900">Account status</h2>
            <p className="text-xs text-slate-500">Distribusi status akun member</p>

            {stats ? (
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3.5">
                  <p className="text-xs font-medium text-emerald-700">Active</p>
                  <p className="mt-1 text-2xl font-bold text-emerald-700">
                    {stats.users.active.toLocaleString("id-ID")}
                  </p>
                </div>
                <div className="rounded-lg border border-red-200 bg-red-50/70 p-3.5">
                  <p className="text-xs font-medium text-red-700">Suspended / Banned</p>
                  <p className="mt-1 text-2xl font-bold text-red-700">
                    {(stats.users.suspended + stats.users.banned).toLocaleString("id-ID")}
                  </p>
                </div>
              </div>
            ) : (
              <Skeleton className="mt-4 h-20 w-full rounded-lg" />
            )}
          </section>

          <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-navy-900">Moderation log</h2>
              <Link
                to="/admin/logs"
                className="text-xs font-semibold text-amber-600 hover:text-amber-700"
              >
                Lihat log lengkap
              </Link>
            </div>

            {logsQuery.isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-10 w-full" />
                ))}
              </div>
            ) : logsQuery.isError ? (
              <ErrorState
                message="Gagal memuat log."
                onRetry={() => logsQuery.refetch()}
              />
            ) : (
              <ModerationLogList items={logsQuery.data?.data ?? []} />
            )}
          </section>
        </div>
      </div>
    </div>
  );
}