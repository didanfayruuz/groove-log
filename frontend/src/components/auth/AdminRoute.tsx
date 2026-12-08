import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { UniversalLoadingScreen } from "@/components/shared/UniversalPage";

export default function AdminRoute() {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) return <UniversalLoadingScreen />;

  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;

  if (user.status === "suspended" || user.status === "banned") {
    return <Navigate to="/suspended" replace />;
  }

  if (user.role !== "admin" && user.role !== "moderator") {
    return <Navigate to="/403" replace />;
  }

  return <Outlet />;
}