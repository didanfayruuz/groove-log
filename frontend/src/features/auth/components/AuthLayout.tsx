import type { ReactNode } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import logoLogin from "@/assets/logo-login.svg";
import { useAuth } from "@/context/AuthContext";

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  disableAutoRedirect?: boolean;
  children: ReactNode;
}

/** Split-screen authentication layout matching the GrooveLog Login & Register mockups. */
export default function AuthLayout({
  title,
  subtitle,
  disableAutoRedirect = false,
  children,
}: AuthLayoutProps) {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (!disableAutoRedirect && !isLoading && user) {
    const state = location.state as {
      from?: { pathname: string; search?: string };
    } | null;
    const isStaff = user.role === "admin" || user.role === "moderator";
    const fromPath = state?.from
      ? `${state.from.pathname}${state.from.search ?? ""}`
      : null;
    const redirectTo = isStaff
      ? fromPath && fromPath.startsWith("/admin")
        ? fromPath
        : "/admin"
      : fromPath && !fromPath.startsWith("/admin")
        ? fromPath
        : "/";
    return <Navigate to={redirectTo} replace />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-page md:flex-row">
      {/* Left branding panel */}
      <div className="flex items-center justify-center px-6 py-10 md:w-[54%] md:py-0 lg:w-[56%]">
        <Link to="/" className="transition hover:opacity-90">
          <img
            src={logoLogin}
            alt="GrooveLog - Music Catalog & Community"
            className="h-auto w-72 max-w-full sm:w-80 lg:w-97.5"
          />
        </Link>
      </div>

      {/* Right form panel */}
      <div className="flex flex-1 items-center justify-center bg-white px-6 py-10 shadow-xl sm:px-12 md:rounded-l-[28px] md:shadow-[-16px_0_48px_rgba(15,23,42,0.12)]">
        <div className="w-full max-w-97.5 space-y-6">
          <div className="space-y-1.5">
            <h1 className="text-[26px] font-bold tracking-tight text-navy-950 sm:text-[28px]">
              {title}
            </h1>
            <p className="text-sm text-slate-500">{subtitle}</p>
          </div>

          {children}
        </div>
      </div>
    </div>
  );
}