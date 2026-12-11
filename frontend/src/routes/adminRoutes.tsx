import { Navigate, Route, Routes } from "react-router-dom";
import AdminGuard from "@/components/admin/AdminGuard";
import AdminDashboardPage from "@/pages/admin/AdminDashboardPage";
import AdminUsersPage from "@/pages/admin/AdminUsersPage";
import AdminReviewsPage from "@/pages/admin/AdminReviewsPage";
import AdminReviewDetailPage from "@/pages/admin/AdminReviewDetailPage";
import AdminCatalogPage from "@/pages/admin/AdminCatalogPage";
import AdminCatalogAddPage from "@/pages/admin/AdminCatalogAddPage";
import AdminCatalogEditPage from "@/pages/admin/AdminCatalogEditPage";
import AdminLogsPage from "@/pages/admin/AdminLogsPage";
import AdminSettingsPage from "@/pages/admin/AdminSettingsPage";

export default function AdminRoutes() {
  return (
    <Routes>
      <Route element={<AdminGuard />}>
        <Route index element={<AdminDashboardPage />} />
        <Route path="users" element={<AdminUsersPage />} />
        <Route path="reviews" element={<AdminReviewsPage />} />
        <Route path="reviews/:id" element={<AdminReviewDetailPage />} />
        <Route path="catalog" element={<AdminCatalogPage />} />
        <Route path="catalog/new" element={<AdminCatalogAddPage />} />
        <Route path="catalog/:id/edit" element={<AdminCatalogEditPage />} />
        <Route path="logs" element={<AdminLogsPage />} />
        <Route path="settings" element={<AdminSettingsPage />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Route>
    </Routes>
  );
}