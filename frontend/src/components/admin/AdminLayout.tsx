import { Outlet } from "react-router-dom";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import AdminSidebar from "./AdminSidebar";

export default function AdminLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F5F6FA]">
      <Navbar />

      <div className="flex flex-1 flex-col md:flex-row">
        <AdminSidebar />
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Bungkus Footer agar margin-top bawaan Footer tidak menciptakan celah abu-abu di bawah sidebar */}
      <div className="[&>footer]:mt-0">
        <Footer />
      </div>
    </div>
  );
}