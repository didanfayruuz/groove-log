import { Routes, Route } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import Layout from "@/components/layout/Layout";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import AdminRoute from "@/components/auth/AdminRoute";
import CatalogPage from "@/pages/CatalogPage";
import LoginPage from "@/pages/LoginPage";
import RegisterPage from "@/pages/RegisterPage";
import ExplorePage from "@/pages/ExplorePage";
import ProfilePage from "@/pages/ProfilePage";
import LibraryPage from "@/pages/LibraryPage";
import AlbumDetailPage from "@/pages/AlbumDetailPage";
import ReviewFormPage from "@/pages/ReviewFormPage";

const Placeholder = ({ name }: { name: string }) => (
  <h1 className="text-2xl font-bold">{name}</h1>
);

export default function App() {
  return (
    <>
      <Routes>
        {/* Auth (full-screen split layout tanpa Navbar/Footer) */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        <Route element={<Layout />}>
          {/* Publik */}
          <Route path="/" element={<ExplorePage />} />
          <Route path="/catalog" element={<CatalogPage />} />
          <Route path="/albums/:id" element={<AlbumDetailPage />} />
          <Route path="/community" element={<Placeholder name="Community" />} />
          <Route path="/users/:username" element={<Placeholder name="Public Profile" />} />

          {/* Harus login */}
          <Route element={<ProtectedRoute />}>
            <Route path="/library" element={<LibraryPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/albums/:id/review" element={<ReviewFormPage />} />
          </Route>

          {/* Admin / moderator */}
          <Route element={<AdminRoute />}>
            <Route path="/admin" element={<Placeholder name="Admin Portal" />} />
          </Route>
        </Route>
      </Routes>
      <Toaster />
    </>
  );
}