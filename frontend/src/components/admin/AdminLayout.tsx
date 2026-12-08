import { ExternalLink, LogOut } from "lucide-react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import AdminSidebar from "./AdminSidebar";

function getPageSectionTitle(pathname: string): string {
  if (pathname.startsWith("/admin/users")) return "Users Management";
  if (pathname.startsWith("/admin/reviews")) return "Reviews & Reports";
  if (pathname.startsWith("/admin/catalog/new")) return "Add Album to Catalog";
  if (pathname.includes("/admin/catalog/") && pathname.endsWith("/edit")) return "Edit Album";
  if (pathname.startsWith("/admin/catalog")) return "Catalog Management";
  if (pathname.startsWith("/admin/settings")) return "Settings & Audit Logs";
  return "Dashboard Overview";
}

export default function AdminLayout() {
  const { pathname } = useLocation();
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] md:flex-row">
      <AdminSidebar />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-gray-200 bg-white px-4 sm:px-6 lg:px-8">
          <p className="text-sm font-semibold text-navy-950">
            {getPageSectionTitle(pathname)}
          </p>

          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-gray-50 hover:text-navy-950"
            >
              <span>View Site</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 md:hidden"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Log out</span>
            </button>
          </div>
        </header>

        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
