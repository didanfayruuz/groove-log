import { useState } from "react";
import { ChevronDown } from "lucide-react";
import type { ModerationAction } from "@/types/api";
import type { AdminTargetType } from "@/features/admin/adminApi";
import { useAdminLogs } from "@/features/admin/useAdminLogs";
import Pagination from "@/components/shared/Pagination";
import { EmptyState, ErrorState } from "@/components/shared/States";
import { AdminTableSkeleton } from "./AdminFeedbackPrimitives";

export default function AuditLogTable() {
  const [targetType, setTargetType] = useState<AdminTargetType | "">("");
  const [action, setAction] = useState<ModerationAction | "">("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);

  const logsQuery = useAdminLogs({
    page,
    limit: 15,
    targetType: targetType || undefined,
    action: action || undefined,
    from: from || undefined,
    to: to || undefined,
  });

  const logs = logsQuery.data?.data ?? [];
  const meta = logsQuery.data?.meta;

  return (
    <section className="rounded-xl border border-gray-200 bg-white shadow-xs">
      <div className="border-b border-gray-100 p-5">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <h2 className="text-base font-bold text-navy-900">Audit Log Moderasi</h2>
            <p className="text-xs text-slate-500">
              Riwayat seluruh aksi admin (filter rentang tanggal maksimal 366 hari).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <select
                aria-label="Filter target type"
                value={targetType}
                onChange={(e) => {
                  setTargetType(e.target.value as AdminTargetType | "");
                  setPage(1);
                }}
                className="h-9 cursor-pointer appearance-none rounded-lg border border-gray-200 bg-white pl-3.5 pr-9 text-xs font-medium text-navy-900 outline-none focus:border-amber-500"
              >
                <option value="">Semua Target</option>
                <option value="user">User</option>
                <option value="review">Review</option>
                <option value="report">Report</option>
                <option value="album">Album</option>
                <option value="comment">Comment</option>
              </select>
              <ChevronDown
                size={15}
                aria-hidden="true"
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
            </div>

            <div className="relative">
              <select
                aria-label="Filter aksi"
                value={action}
                onChange={(e) => {
                  setAction(e.target.value as ModerationAction | "");
                  setPage(1);
                }}
                className="h-9 cursor-pointer appearance-none rounded-lg border border-gray-200 bg-white pl-3.5 pr-9 text-xs font-medium text-navy-900 outline-none focus:border-amber-500"
              >
                <option value="">Semua Aksi</option>
                <option value="user.status_change">user.status_change</option>
                <option value="user.role_change">user.role_change</option>
                <option value="review.hide">review.hide</option>
                <option value="review.restore">review.restore</option>
                <option value="report.resolve">report.resolve</option>
                <option value="report.dismiss">report.dismiss</option>
                <option value="catalog.create">catalog.create</option>
                <option value="catalog.update">catalog.update</option>
                <option value="catalog.delete">catalog.delete</option>
                <option value="comment.hide">comment.hide</option>
              </select>
              <ChevronDown
                size={15}
                aria-hidden="true"
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
            </div>

            <input
              type="date"
              aria-label="Dari tanggal"
              value={from}
              onChange={(e) => {
                setFrom(e.target.value);
                setPage(1);
              }}
              className="h-9 rounded-lg border border-gray-200 px-2.5 text-xs text-navy-900"
            />
            <span className="text-xs text-slate-400">s/d</span>
            <input
              type="date"
              aria-label="Sampai tanggal"
              value={to}
              onChange={(e) => {
                setTo(e.target.value);
                setPage(1);
              }}
              className="h-9 rounded-lg border border-gray-200 px-2.5 text-xs text-navy-900"
            />
          </div>
        </div>
      </div>

      {logsQuery.isLoading ? (
        <AdminTableSkeleton rows={6} cols={5} />
      ) : logsQuery.isError ? (
        <ErrorState
          message="Gagal memuat audit log."
          onRetry={() => logsQuery.refetch()}
        />
      ) : logs.length === 0 ? (
        <EmptyState title="Belum ada log moderasi" />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-gray-100 bg-slate-50/70 font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Waktu</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Target</th>
                <th className="px-5 py-3">Reason / Catatan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/60">
                  <td className="px-5 py-3 whitespace-nowrap text-slate-500">
                    {new Date(log.createdAt).toLocaleString("id-ID")}
                  </td>
                  <td className="px-4 py-3 font-semibold text-navy-900">
                    @{log.actor.username}{" "}
                    <span className="font-normal text-slate-400">({log.actor.role})</span>
                  </td>
                  <td className="px-4 py-3 font-mono font-medium text-amber-700">
                    {log.action}
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-700">
                      {log.targetType}:{log.targetId.slice(0, 8)}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-slate-700">{log.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {meta && meta.totalPages > 1 && (
        <div className="border-t border-gray-100 px-5 py-3.5">
          <div className="[&>nav]:mt-0">
            <Pagination
              page={meta.page}
              totalPages={meta.totalPages}
              onPageChange={setPage}
            />
          </div>
        </div>
      )}
    </section>
  );
}