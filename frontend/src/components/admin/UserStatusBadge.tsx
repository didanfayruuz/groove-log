import type { AdminUserRole, AdminUserStatus } from "@/features/admin/adminApi";

const STATUS_STYLE: Record<AdminUserStatus, { label: string; cls: string }> = {
  active: { label: "Active", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  suspended: { label: "Suspended", cls: "bg-red-50 text-red-700 border-red-200" },
  banned: { label: "Banned", cls: "bg-red-100 text-red-800 border-red-300" },
};

const ROLE_STYLE: Record<AdminUserRole, { label: string; cls: string }> = {
  admin: { label: "Admin", cls: "bg-amber-50 text-amber-700 border-amber-200" },
  moderator: { label: "Moderator", cls: "bg-indigo-50 text-indigo-700 border-indigo-200" },
  member: { label: "Member", cls: "bg-slate-100 text-slate-700 border-slate-200" },
};

export function UserStatusBadge({ status }: { status: AdminUserStatus }) {
  const cfg = STATUS_STYLE[status] ?? STATUS_STYLE.active;
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cfg.cls}`}>
      {cfg.label}
    </span>
  );
}

export function UserRoleBadge({ role }: { role: AdminUserRole }) {
  const cfg = ROLE_STYLE[role] ?? ROLE_STYLE.member;
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cfg.cls}`}>
      {cfg.label}
    </span>
  );
}