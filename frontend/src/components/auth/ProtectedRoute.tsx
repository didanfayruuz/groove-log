import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

export default function ProtectedRoute() {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) return <div className="p-8 text-center">Memuat...</div>;

  if (!user) {
    // simpan halaman asal supaya setelah login bisa kembali
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}