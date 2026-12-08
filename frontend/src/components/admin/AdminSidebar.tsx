import { NavLink } from "react-router-dom";
import {
  Disc3,
  LayoutDashboard,
  MessageSquareWarning,
  Settings,
  Users,
} from "lucide-react";
import UserAvatar from "@/components/shared/UserAvatar";
import { useAdminPermissions } from "@/features/admin/useAdminMe";

const SIDEBAR_ITEMS = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/admin/users", label: "Users", icon: Users, end: false },
  { to: "/admin/reviews", label: "Reviews", icon: MessageSquareWarning, end: false },
  { to: "/admin/catalog", label: "Catalog", icon: Disc3, end: false },
  { to: "/admin/settings", label: "Pengaturan", icon: Settings, end: false },
] as const;

export default function AdminSidebar() {
  const { user } = useAdminPermissions();

  return (
    <aside className="flex w-full shrink-0 flex-col justify-between bg-navy-900 text-slate-300 md:w-60">
      <div className="py-5">
        <p className="px-5 pb-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Admin Portal
        </p>

        <nav className="flex flex-row gap-1 overflow-x-auto px-2 md:flex-col md:px-0">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `relative flex shrink-0 items-center gap-3 px-4 py-2.5 text-sm font-medium transition md:px-5 ${
                    isActive
                      ? "bg-navy-800/90 font-semibold text-white before:absolute before:bottom-0 before:left-0 before:h-0.5 before:w-full before:bg-amber-500 md:before:top-0 md:before:h-full md:before:w-1"
                      : "text-slate-300 hover:bg-navy-800/50 hover:text-white"
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Footer profil admin di kiri bawah sidebar */}
      <div className="hidden border-t border-navy-800 p-4 md:flex md:items-center md:gap-3">
        <UserAvatar
          username={user?.username ?? "admin"}
          displayName={user?.displayName}
          avatarUrl={user?.avatarUrl}
          size="sm"
          className="bg-amber-500 text-navy-950"
        />
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-white">
            {user?.displayName || user?.username || "Admin GrooveLog"}
          </p>
          <p className="truncate text-[11px] capitalize text-slate-400">
            {user?.role === "admin" ? "Admin GrooveLog" : user?.role ?? "Staff"}
          </p>
        </div>
      </div>
    </aside>
  );
}