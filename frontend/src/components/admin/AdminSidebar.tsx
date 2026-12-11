import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  Disc3,
  LayoutDashboard,
  LogOut,
  MessageSquareWarning,
  ScrollText,
  Settings,
  Users,
} from "lucide-react";
import logo from "@/assets/logo-footer.svg";
import UserAvatar from "@/components/shared/UserAvatar";
import { useAuth } from "@/context/AuthContext";
import { useAdminPermissions } from "@/features/admin/useAdminMe";

const SIDEBAR_ITEMS = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/admin/users", label: "Users", icon: Users, end: false },
  { to: "/admin/reviews", label: "Reviews", icon: MessageSquareWarning, end: false },
  { to: "/admin/catalog", label: "Catalog", icon: Disc3, end: false },
  { to: "/admin/logs", label: "Audit Logs", icon: ScrollText, end: false },
  { to: "/admin/settings", label: "Settings", icon: Settings, end: false },
] as const;

export default function AdminSidebar() {
  const { user } = useAdminPermissions();
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <aside className="flex w-full shrink-0 flex-col justify-between bg-[#0F172A] text-slate-300 md:sticky md:top-0 md:h-screen md:w-60">
      <div>
        {/* Brand + ADMIN pill matching Admin SVG */}
        <div className="flex items-center justify-between gap-2 px-5 pb-4 pt-5">
          <Link to="/admin" className="flex items-center gap-2 transition hover:opacity-90">
            <img src={logo} alt="GrooveLog" className="h-7 w-auto" />
          </Link>
          <span className="rounded-full bg-amber-500 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#1A1206]">
            ADMIN
          </span>
        </div>

        <nav
          aria-label="Admin navigation"
          className="mt-2 flex flex-row gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:px-4 md:pb-0"
        >
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `relative flex shrink-0 items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? "bg-[#1E293B] font-semibold text-white before:absolute before:bottom-0 before:left-0 before:h-0.5 before:w-full before:rounded-full before:bg-amber-500 md:before:top-0 md:before:h-full md:before:w-[3px]"
                      : "text-slate-400 hover:bg-[#1E293B]/60 hover:text-white"
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Footer profil admin + logout di kiri bawah sidebar */}
      <div className="hidden border-t border-[#1E293B] p-4 md:flex md:items-center md:justify-between md:gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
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

        <button
          type="button"
          onClick={handleLogout}
          title="Log out"
          aria-label="Log out"
          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-[#1E293B] hover:text-white"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
}
