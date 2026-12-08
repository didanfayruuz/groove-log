import type { ReactNode } from "react";
import logoLogin from "@/assets/logo-login.svg";

interface UniversalPageProps {
  title?: string;
  subtitle?: string;
  children: ReactNode;
  maxWidthClass?: string;
}

/** Base shell untuk halaman statis, informasi sistem, atau status halaman. */
export default function UniversalPage({
  title,
  subtitle,
  children,
  maxWidthClass = "max-w-3xl",
}: UniversalPageProps) {
  return (
    <div className={`mx-auto w-full ${maxWidthClass} py-6`}>
      {(title || subtitle) && (
        <div className="mb-6 space-y-1.5">
          {title && (
            <h1 className="text-2xl font-bold tracking-tight text-navy-950">{title}</h1>
          )}
          {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}
        </div>
      )}
      {children}
    </div>
  );
}

/** Tampilan loading screen standar sesuai desain Universal page.png. */
export function UniversalLoadingScreen({
  title = "Loading...",
  subtitle = "Please wait while we get things ready.",
}: {
  title?: string;
  subtitle?: string;
}) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-6 text-center">
      <img
        src={logoLogin}
        alt="GrooveLog"
        className="mb-6 h-auto w-48 max-w-full"
      />
      <h2 className="text-lg font-bold text-navy-950">{title}</h2>
      <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
      <div className="mt-5 h-1.5 w-44 overflow-hidden rounded-full bg-gray-200">
        <div className="h-full w-1/3 animate-pulse rounded-full bg-brand" />
      </div>
    </div>
  );
}