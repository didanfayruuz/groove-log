import AuditLogTable from "@/components/admin/AuditLogTable";

export default function AdminLogsPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-900">
            Audit Logs
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Riwayat seluruh aktivitas moderasi, perubahan status/role user, dan pembaruan katalog.
          </p>
        </div>
      </div>

      <AuditLogTable />
    </div>
  );
}
