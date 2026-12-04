import { Routes, Route } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import Layout from "@/components/layout/Layout";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import AdminRoute from "@/components/auth/AdminRoute";

const Placeholder = ({ name }: { name: string }) => (
  <h1 className="text-2xl font-bold">{name}</h1>
);

export default function App() {
  return (
    <>
      <Routes>
        <Route element={<Layout />}>
          {/* Publik */}
          <Route path="/" element={<Placeholder name="Explore" />} />
          <Route path="/catalog" element={<Placeholder name="Catalog" />} />
          <Route path="/albums/:id" element={<Placeholder name="Album Detail" />} />
          <Route path="/community" element={<Placeholder name="Community" />} />
          <Route path="/login" element={<Placeholder name="Login" />} />
          <Route path="/register" element={<Placeholder name="Register" />} />
          <Route path="/users/:username" element={<Placeholder name="Public Profile" />} />

          {/* Harus login */}
          <Route element={<ProtectedRoute />}>
            <Route path="/library" element={<Placeholder name="My Library" />} />
            <Route path="/profile" element={<Placeholder name="My Profile" />} />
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