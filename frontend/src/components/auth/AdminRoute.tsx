import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

export default function AdminRoute() {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) return <div className="p-8 text-center">Memuat...</div>;

  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;

  if (user.role !== "admin" && user.role !== "moderator") {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}