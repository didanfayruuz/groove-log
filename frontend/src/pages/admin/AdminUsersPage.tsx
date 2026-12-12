import { useState } from "react";
import { ChevronDown, Download, Loader2, Plus, Search, Shield } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import UserAvatar from "@/components/shared/UserAvatar";
import Pagination from "@/components/shared/Pagination";
import { EmptyState, ErrorState } from "@/components/shared/States";
import {
  extractApiErrorMessage,
  type AdminUserItem,
  type AdminUserRole,
  type AdminUserStatus,
} from "@/features/admin/adminApi";
import { useAdminPermissions } from "@/features/admin/useAdminMe";
import {
  useAdminUsers,
  useChangeUserRole,
  useChangeUserStatus,
} from "@/features/admin/useAdminUsers";
import { UserRoleBadge, UserStatusBadge } from "@/components/admin/UserStatusBadge";
import {
  AdminFieldError,
  AdminTableSkeleton,
} from "@/components/admin/AdminFeedbackPrimitives";
import { downloadCsv } from "@/features/admin/csvExport";

type StatusModalState = {
  user: AdminUserItem;
  targetStatus: AdminUserStatus;
} | null;

type RoleModalState = {
  user: AdminUserItem;
  targetRole: AdminUserRole;
} | null;

const STATUS_CHIPS: { label: string; value: AdminUserStatus | "all" }[] = [
  { label: "All", value: "all" },
  { label: "Active", value: "active" },
  { label: "Suspended", value: "suspended" },
  { label: "Banned", value: "banned" },
];

const STATUS_OPTIONS_BY_CURRENT: Record<
  AdminUserStatus,
  { value: AdminUserStatus; label: string }[]
> = {
  active: [
    { value: "suspended", label: "Suspended (Tangguhkan sementara)" },
    { value: "banned", label: "Banned (Blokir permanen)" },
  ],
  suspended: [
    { value: "active", label: "Active (Aktifkan kembali)" },
    { value: "banned", label: "Banned (Eskalasi blokir permanen)" },
  ],
  banned: [
    { value: "active", label: "Active (Unban & aktifkan kembali)" },
    { value: "suspended", label: "Suspended (Unban ke status ditangguhkan)" },
  ],
};

function getStatusModalCopy(user: AdminUserItem, targetStatus: AdminUserStatus) {
  if (user.status === "banned") {
    return {
      title: "Konfirmasi Unban User",
      description: `Cabut status banned akun @${user.username}. Alasan pencabutan ban wajib dicatat ke audit log.`,
      reasonLabel: "Alasan unban (wajib, 3–500 karakter)",
      reasonPlaceholder:
        "Contoh: Banding diterima setelah verifikasi, akun dipulihkan...",
      submitLabel: "Konfirmasi Unban",
      submitClass: "bg-amber-500 hover:bg-amber-600",
    };
  }
  if (targetStatus === "banned") {
    return {
      title: "Konfirmasi Ban Permanen",
      description: `Ubah status akun @${user.username} dari "${user.status}" menjadi banned permanen.`,
      reasonLabel: "Alasan ban permanen (wajib, 3–500 karakter)",
      reasonPlaceholder:
        "Tuliskan pelanggaran atau alasan ban permanen untuk audit log...",
      submitLabel: "Ban User",
      submitClass: "bg-red-700 hover:bg-red-800",
    };
  }
  if (targetStatus === "suspended") {
    return {
      title: "Konfirmasi Suspend User",
      description: `Tangguhkan sementara akun @${user.username} dari status "${user.status}".`,
      reasonLabel: "Alasan suspend (wajib, 3–500 karakter)",
      reasonPlaceholder:
        "Tuliskan alasan penangguhan sementara untuk audit log...",
      submitLabel: "Suspend User",
      submitClass: "bg-red-600 hover:bg-red-700",
    };
  }
  return {
    title: "Konfirmasi Aktivasi User",
    description: `Aktifkan kembali akun @${user.username} dari status "${user.status}".`,
    reasonLabel: "Alasan aktivasi (wajib, 3–500 karakter)",
    reasonPlaceholder: "Tuliskan alasan pengaktifan kembali akun...",
    submitLabel: "Activate User",
    submitClass: "bg-emerald-600 hover:bg-emerald-700",
  };
}

export default function AdminUsersPage() {
  const { user: authUser } = useAuth();
  const { permissions, user: currentStaff } = useAdminPermissions();
  const currentUserId = currentStaff?.id ?? authUser?.id;

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<AdminUserStatus | "all">("all");
  const [roleFilter, setRoleFilter] = useState<AdminUserRole | "all">("all");
  const [page, setPage] = useState(1);

  const [statusModal, setStatusModal] = useState<StatusModalState>(null);
  const [roleModal, setRoleModal] = useState<RoleModalState>(null);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState("");

  const usersQuery = useAdminUsers({
    page,
    limit: 15,
    q: search.trim() || undefined,
    status: statusFilter === "all" ? undefined : statusFilter,
    role: roleFilter === "all" ? undefined : roleFilter,
    sort: "newest",
  });

  const statusMutation = useChangeUserStatus();
  const roleMutation = useChangeUserRole();

  const users = usersQuery.data?.data ?? [];
  const meta = usersQuery.data?.meta;

  const validateReason = (val: string) => {
    const trimmed = val.trim();
    if (trimmed.length < 3 || trimmed.length > 500) {
      setReasonError("Alasan wajib diisi antara 3–500 karakter.");
      return null;
    }
    setReasonError("");
    return trimmed;
  };

  const openStatusDialog = (user: AdminUserItem, targetStatus: AdminUserStatus) => {
    setReason("");
    setReasonError("");
    setStatusModal({ user, targetStatus });
  };

  const openRoleDialog = (user: AdminUserItem) => {
    setReason("");
    setReasonError("");
    setRoleModal({ user, targetRole: user.role });
  };

  const handleConfirmStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!statusModal) return;
    const cleanReason = validateReason(reason);
    if (!cleanReason) return;

    try {
      await statusMutation.mutateAsync({
        id: statusModal.user.id,
        status: statusModal.targetStatus,
        reason: cleanReason,
      });
      const isUnban = statusModal.user.status === "banned";
      toast.success(
        isUnban
          ? `@${statusModal.user.username} berhasil di-unban (status: ${statusModal.targetStatus}).`
          : `Status @${statusModal.user.username} berhasil diubah menjadi ${statusModal.targetStatus}.`
      );
      setStatusModal(null);
    } catch (err) {
      toast.error(extractApiErrorMessage(err, "Gagal mengubah status user."));
    }
  };

  const handleConfirmRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleModal) return;
    const cleanReason = validateReason(reason);
    if (!cleanReason) return;

    try {
      await roleMutation.mutateAsync({
        id: roleModal.user.id,
        role: roleModal.targetRole,
        reason: cleanReason,
      });
      toast.success(
        `Role @${roleModal.user.username} berhasil diubah menjadi ${roleModal.targetRole}.`
      );
      setRoleModal(null);
    } catch (err) {
      toast.error(extractApiErrorMessage(err, "Gagal mengubah role user."));
    }
  };

  const handleExportCsv = () => {
    if (!users.length) {
      toast.info("Tidak ada data user untuk diekspor.");
      return;
    }
    downloadCsv(
      `groovelog-users-page-${page}.csv`,
      ["Username", "Display Name", "Email", "Role", "Status", "Reviews", "Joined"],
      users.map((u) => [
        u.username,
        u.displayName ?? "",
        u.email ?? "—",
        u.role,
        u.status,
        u.reviewCount,
        new Date(u.createdAt).toISOString(),
      ])
    );
    toast.success("Daftar user halaman aktif berhasil diunduh.");
  };

  const startItem = meta && meta.total > 0 ? (meta.page - 1) * meta.limit + 1 : 0;
  const endItem = meta ? Math.min(meta.page * meta.limit, meta.total) : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Users Management</h1>
          <p className="mt-1 text-sm text-slate-600">
            Kelola status akun, peran admin, dan pantau aktivitas review member.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-sm font-semibold text-navy-900 shadow-xs hover:bg-gray-50"
          >
            <Download className="h-4 w-4" />
            <span>+ Unduh CSV</span>
          </button>

          {/* TODO: Hubungkan jika endpoint POST /api/admin/users ditambahkan di backend */}
          <button
            type="button"
            disabled={!permissions.canChangeRoles}
            title={
              permissions.canChangeRoles
                ? "Buat akun staf/user baru"
                : "Butuh akses admin"
            }
            onClick={() =>
              toast.info(
                "Pembuatan user manual dari Admin belum memiliki endpoint backend; user dapat mendaftar lewat /register lalu diubah rolenya di sini."
              )
            }
            className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-3.5 py-2 text-sm font-semibold text-white shadow-xs hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            <span>+ Tambah user</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 lg:max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={
                permissions.canViewEmails
                  ? "Cari username, nama, atau email..."
                  : "Cari username atau nama..."
              }
              className="h-10 w-full rounded-lg border border-gray-200 bg-white pl-9 pr-3 text-sm text-navy-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {STATUS_CHIPS.map((chip) => {
              const active = statusFilter === chip.value;
              return (
                <button
                  key={chip.value}
                  type="button"
                  onClick={() => {
                    setStatusFilter(chip.value);
                    setPage(1);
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

            <div className="relative">
              <select
                aria-label="Filter role"
                value={roleFilter}
                onChange={(e) => {
                  setRoleFilter(e.target.value as AdminUserRole | "all");
                  setPage(1);
                }}
                className="h-8 cursor-pointer appearance-none rounded-lg border border-gray-200 bg-white pl-3.5 pr-9 text-xs font-semibold text-navy-900 outline-none focus:border-amber-500"
              >
                <option value="all">Semua Role</option>
                <option value="member">Member</option>
                <option value="admin">Admin</option>
              </select>
              <ChevronDown
                size={15}
                aria-hidden="true"
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Table Card */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xs">
        {usersQuery.isLoading ? (
          <AdminTableSkeleton rows={8} cols={6} />
        ) : usersQuery.isError ? (
          <ErrorState
            message="Gagal memuat daftar user."
            onRetry={() => usersQuery.refetch()}
          />
        ) : users.length === 0 ? (
          <EmptyState
            title="Tidak ada user ditemukan"
            description="Coba ubah kata kunci pencarian atau filter status."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-gray-100 bg-slate-50/70 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">User</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Role</th>
                  <th className="px-4 py-3.5">Joined</th>
                  <th className="px-4 py-3.5 text-right">Reviews</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {users.map((u) => {
                  const isSelf = currentUserId === u.id;

                  return (
                    <tr key={u.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <UserAvatar
                            username={u.username}
                            displayName={u.displayName}
                            avatarUrl={u.avatarUrl}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="truncate font-semibold text-navy-900">
                                {u.displayName || u.username}{" "}
                                <span className="font-normal text-slate-500">
                                  @{u.username}
                                </span>
                              </p>
                              {isSelf && (
                                <span className="inline-flex shrink-0 items-center rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-800">
                                  You
                                </span>
                              )}
                            </div>
                            <p className="truncate text-xs text-slate-500">
                              {u.email ?? "—"}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <UserStatusBadge status={u.status} />
                      </td>

                      <td className="px-4 py-3.5">
                        <UserRoleBadge role={u.role} />
                      </td>

                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        {new Date(u.createdAt).toLocaleDateString("id-ID", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>

                      <td className="px-4 py-3.5 text-right font-medium text-navy-900">
                        {u.reviewCount}
                      </td>

                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-2">
                          {u.status === "active" ? (
                            <>
                              <button
                                type="button"
                                disabled={isSelf}
                                title={
                                  isSelf
                                    ? "Cannot modify your own account"
                                    : "Suspend user (alasan wajib)"
                                }
                                onClick={() => openStatusDialog(u, "suspended")}
                                className="rounded-md border border-orange-200 bg-orange-50 px-2.5 py-1 text-xs font-semibold text-orange-700 transition hover:bg-orange-100 disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                Suspend
                              </button>
                              <button
                                type="button"
                                disabled={isSelf}
                                title={
                                  isSelf
                                    ? "Cannot modify your own account"
                                    : "Ban user permanen (alasan wajib)"
                                }
                                onClick={() => openStatusDialog(u, "banned")}
                                className="rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                Ban
                              </button>
                            </>
                          ) : u.status === "suspended" ? (
                            <button
                              type="button"
                              disabled={isSelf}
                              title={
                                isSelf
                                  ? "Cannot modify your own account"
                                  : "Aktifkan kembali akun"
                              }
                              onClick={() => openStatusDialog(u, "active")}
                              className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              Activate
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={isSelf}
                              title={
                                isSelf
                                  ? "Cannot modify your own account"
                                  : "Unban user (alasan wajib)"
                              }
                              onClick={() => openStatusDialog(u, "active")}
                              className="rounded-md border border-amber-400 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              Unban
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={isSelf || !permissions.canChangeRoles}
                            title={
                              isSelf
                                ? "Cannot modify your own account"
                                : !permissions.canChangeRoles
                                  ? "Butuh akses admin"
                                  : "Ubah role"
                            }
                            onClick={() => openRoleDialog(u)}
                            className="inline-flex items-center gap-1 rounded-md border border-gray-200 bg-white px-2.5 py-1 text-xs font-semibold text-navy-900 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <Shield className="h-3.5 w-3.5" />
                            <span>Role</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Footer Info & Pagination */}
        {meta && meta.total > 0 && (
          <div className="flex flex-col items-center justify-between gap-3 border-t border-gray-100 px-5 py-3.5 sm:flex-row">
            <p className="text-xs text-slate-500">
              Menampilkan <span className="font-semibold text-navy-900">{startItem}</span>–
              <span className="font-semibold text-navy-900">{endItem}</span> dari{" "}
              <span className="font-semibold text-navy-900">{meta.total}</span> user
            </p>
            <div className="[&>nav]:mt-0">
              <Pagination
                page={meta.page}
                totalPages={meta.totalPages}
                onPageChange={setPage}
              />
            </div>
          </div>
        )}
      </div>

      {/* Modal Ubah Status */}
      <Dialog open={Boolean(statusModal)} onOpenChange={(o) => !o && setStatusModal(null)}>
        <DialogContent className="sm:max-w-md bg-white p-6">
          {statusModal && (() => {
            const copy = getStatusModalCopy(statusModal.user, statusModal.targetStatus);
            const allowedOptions = STATUS_OPTIONS_BY_CURRENT[statusModal.user.status];
            return (
              <>
                <DialogHeader>
                  <DialogTitle className="text-lg font-bold text-navy-900">
                    {copy.title}
                  </DialogTitle>
                  <DialogDescription>{copy.description}</DialogDescription>
                </DialogHeader>

                <form onSubmit={handleConfirmStatus} className="space-y-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase text-slate-500">
                      Status Baru
                    </label>
                    <div className="relative">
                      <select
                        value={statusModal.targetStatus}
                        onChange={(e) =>
                          setStatusModal({
                            ...statusModal,
                            targetStatus: e.target.value as AdminUserStatus,
                          })
                        }
                        className="h-10 w-full cursor-pointer appearance-none rounded-lg border border-gray-200 bg-white pl-3.5 pr-9 text-sm font-medium text-navy-900 outline-none focus:border-amber-500"
                      >
                        {allowedOptions.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        size={15}
                        aria-hidden="true"
                        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="user-status-reason"
                      className="mb-1.5 block text-sm font-semibold text-navy-900"
                    >
                      {copy.reasonLabel}
                    </label>
                    <textarea
                      id="user-status-reason"
                      rows={3}
                      maxLength={500}
                      value={reason}
                      onChange={(e) => {
                        setReason(e.target.value);
                        if (reasonError) setReasonError("");
                      }}
                      placeholder={copy.reasonPlaceholder}
                      className={`w-full rounded-lg border p-3 text-sm outline-none focus:ring-2 ${
                        reasonError
                          ? "border-red-500 focus:ring-red-200"
                          : "border-gray-200 focus:border-amber-500 focus:ring-amber-500/20"
                      }`}
                    />
                    <AdminFieldError message={reasonError} />
                  </div>

                  <DialogFooter className="bg-transparent border-0 p-0 m-0">
                    <button
                      type="button"
                      onClick={() => setStatusModal(null)}
                      className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-navy-900 hover:bg-gray-50"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      disabled={statusMutation.isPending}
                      className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:opacity-60 ${copy.submitClass}`}
                    >
                      {statusMutation.isPending && (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      )}
                      {copy.submitLabel}
                    </button>
                  </DialogFooter>
                </form>
              </>
            );
          })()}
        </DialogContent>
      </Dialog>

      {/* Modal Ubah Role */}
      <Dialog open={Boolean(roleModal)} onOpenChange={(o) => !o && setRoleModal(null)}>
        <DialogContent className="sm:max-w-md bg-white p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-navy-900">
              Ubah Role User
            </DialogTitle>
            <DialogDescription>
              {roleModal ? `Atur hak akses untuk @${roleModal.user.username}.` : ""}
            </DialogDescription>
          </DialogHeader>

          {roleModal && (
            <form onSubmit={handleConfirmRole} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase text-slate-500">
                  Role Baru
                </label>
                <div className="relative">
                  <select
                    value={roleModal.targetRole}
                    onChange={(e) =>
                      setRoleModal({
                        ...roleModal,
                        targetRole: e.target.value as AdminUserRole,
                      })
                    }
                    className="h-10 w-full cursor-pointer appearance-none rounded-lg border border-gray-200 bg-white pl-3.5 pr-9 text-sm font-medium text-navy-900 outline-none focus:border-amber-500"
                  >
                    <option value="member">Member</option>
                    <option value="admin">Admin</option>
                  </select>
                  <ChevronDown
                    size={15}
                    aria-hidden="true"
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="user-role-reason"
                  className="mb-1.5 block text-sm font-semibold text-navy-900"
                >
                  Alasan perubahan role (wajib, 3–500 karakter)
                </label>
                <textarea
                  id="user-role-reason"
                  rows={3}
                  maxLength={500}
                  value={reason}
                  onChange={(e) => {
                    setReason(e.target.value);
                    if (reasonError) setReasonError("");
                  }}
                  placeholder="Contoh: Promosi menjadi admin GrooveLog..."
                  className={`w-full rounded-lg border p-3 text-sm outline-none focus:ring-2 ${
                    reasonError
                      ? "border-red-500 focus:ring-red-200"
                      : "border-gray-200 focus:border-amber-500 focus:ring-amber-500/20"
                  }`}
                />
                <AdminFieldError message={reasonError} />
              </div>

              <DialogFooter className="bg-transparent border-0 p-0 m-0">
                <button
                  type="button"
                  onClick={() => setRoleModal(null)}
                  className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-navy-900 hover:bg-gray-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={roleMutation.isPending}
                  className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-600 disabled:opacity-60"
                >
                  {roleMutation.isPending && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
                  Simpan role
                </button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}