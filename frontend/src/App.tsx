import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { useAuth } from "@/context/AuthContext";
import ErrorBoundary from "@/components/shared/ErrorBoundary";
import SplashScreen from "@/components/shared/SplashScreen";
import BrandLoadingScreen from "@/components/shared/BrandLoadingScreen";
import Layout from "@/components/layout/Layout";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import CatalogPage from "@/pages/CatalogPage";
import AlbumDetailPage from "@/pages/AlbumDetailPage";
import AlbumReviewsPage from "@/pages/AlbumReviewsPage";
import ReviewFormPage from "@/pages/ReviewFormPage";
import LoginPage from "@/pages/LoginPage";
import RegisterPage from "@/pages/RegisterPage";
import ForgotPasswordPage from "@/pages/ForgotPasswordPage";
import ExplorePage from "@/pages/ExplorePage";
import ProfilePage from "@/pages/ProfilePage";
import LibraryPage from "@/pages/LibraryPage";
import NotFoundPage from "@/pages/NotFoundPage";
import AccessDeniedPage from "@/pages/AccessDeniedPage";
import AccountSuspendedPage from "@/pages/AccountSuspendedPage";
import AdminRoutes from "@/routes/adminRoutes";

const CommunityPage = lazy(() => import("@/pages/CommunityPage"));

export default function App() {
  const { isLoading } = useAuth();

  if (isLoading) {
    return <SplashScreen />;
  }

  return (
    <ErrorBoundary>
      <Routes>
        {/* Auth (full-screen split layout tanpa Navbar/Footer) */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />

        <Route element={<Layout />}>
          {/* Publik */}
          <Route path="/" element={<ExplorePage />} />
          <Route path="/catalog" element={<CatalogPage />} />
          <Route path="/albums/:id" element={<AlbumDetailPage />} />
          <Route path="/albums/:id/reviews" element={<AlbumReviewsPage />} />
          <Route
            path="/community"
            element={
              <Suspense fallback={<BrandLoadingScreen variant="universal" />}>
                <CommunityPage />
              </Suspense>
            }
          />
          <Route path="/users/:username" element={<ProfilePage />} />

          {/* Harus login */}
          <Route element={<ProtectedRoute />}>
            <Route path="/library" element={<LibraryPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/albums/:id/review" element={<ReviewFormPage />} />
          </Route>

          {/* System / Error pages */}
          <Route path="/403" element={<AccessDeniedPage />} />
          <Route path="/suspended" element={<AccountSuspendedPage />} />
          <Route path="/404" element={<NotFoundPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>

        {/* Admin (isolated route tree + AdminGuard + AdminLayout) */}
        <Route path="/admin/*" element={<AdminRoutes />} />
      </Routes>
      <Toaster />
    </ErrorBoundary>
  );
}