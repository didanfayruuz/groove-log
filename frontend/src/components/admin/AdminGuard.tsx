import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { useAdminMe } from "@/features/admin/useAdminMe";
import { ApiError } from "@/services/api";
import { Skeleton } from "@/components/ui/skeleton";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import AdminLayout from "./AdminLayout";
import { AdminForbiddenView } from "./AdminFeedbackPrimitives";

function AdminShellSkeleton() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F5F6FA]">
      <Navbar />
      <div className="flex flex-1 flex-col md:flex-row">
        <div className="w-full bg-navy-900 p-4 md:w-60">
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-9 w-full bg-navy-800" />
            ))}
          </div>
        </div>
        <div className="flex-1 space-y-6 p-6">
          <Skeleton className="h-8 w-56" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-28 w-full rounded-xl" />
            ))}
          </div>
          <Skeleton className="h-72 w-full rounded-xl" />
        </div>
      </div>
      <div className="[&>footer]:mt-0">
        <Footer />
      </div>
    </div>
  );
}

export default function AdminGuard() {
  const { user, isLoading: authLoading } = useAuth();
  const location = useLocation();
  const adminMeQuery = useAdminMe();

  if (authLoading || (user && adminMeQuery.isLoading)) {
    return <AdminShellSkeleton />;
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (user.role !== "admin" && user.role !== "moderator") {
    return (
      <div className="flex min-h-screen flex-col">
        <Navbar />
        <main className="flex-1">
          <AdminForbiddenView />
        </main>
        <div className="[&>footer]:mt-0">
          <Footer />
        </div>
      </div>
    );
  }

  if (adminMeQuery.isError) {
    const err = adminMeQuery.error;
    if (err instanceof ApiError && err.status === 401) {
      return <Navigate to="/login" replace state={{ from: location }} />;
    }
    return (
      <div className="flex min-h-screen flex-col">
        <Navbar />
        <main className="flex-1">
          <AdminForbiddenView
            message={
              err instanceof ApiError
                ? err.message
                : "Gagal memverifikasi sesi admin."
            }
          />
        </main>
        <div className="[&>footer]:mt-0">
          <Footer />
        </div>
      </div>
    );
  }

  return <AdminLayout />;
}