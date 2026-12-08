import { useEffect, useState } from "react";
import logoDark from "@/assets/logo-login.svg";

interface BrandLoadingScreenProps {
  variant?: "splash" | "universal";
  delayMs?: number;
  minDurationMs?: number;
}

export default function BrandLoadingScreen({
  variant = "universal",
  delayMs = 200,
  minDurationMs = 0,
}: BrandLoadingScreenProps) {
  const [visible, setVisible] = useState(delayMs === 0);

  useEffect(() => {
    if (delayMs <= 0) {
      setVisible(true);
      return;
    }
    const timer = window.setTimeout(() => setVisible(true), delayMs);
    return () => window.clearTimeout(timer);
  }, [delayMs]);

  useEffect(() => {
    if (minDurationMs <= 0) return;
    const hold = window.setTimeout(() => {}, minDurationMs);
    return () => window.clearTimeout(hold);
  }, [minDurationMs]);

  if (!visible) return null;

  if (variant === "splash") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-page px-6 py-12 text-center"
      >
        <span className="sr-only">Loading</span>
        <div />

        <div className="flex flex-col items-center">
          <img
            src={logoDark}
            alt="GrooveLog"
            className="h-24 w-auto object-contain sm:h-28"
          />
          <p className="mt-4 text-sm font-medium text-slate-600">
            Your next discovery starts here.
          </p>

          {/* 3 garis indikator */}
          <div className="mt-6 flex items-center gap-2" aria-hidden="true">
            <span className="animate-groovelog-dot h-1.5 w-6 rounded-full bg-brand" />
            <span
              className="animate-groovelog-dot h-1.5 w-6 rounded-full bg-gray-300"
              style={{ animationDelay: "0.2s" }}
            />
            <span
              className="animate-groovelog-dot h-1.5 w-6 rounded-full bg-gray-300"
              style={{ animationDelay: "0.4s" }}
            />
          </div>
        </div>

        <p className="text-xs font-medium tracking-wide text-slate-600">
          Discover. Collect. Connect.
        </p>
      </div>
    );
  }

  // Varian "universal"
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[70vh] w-full flex-col items-center justify-center bg-page px-6 text-center"
    >
      <span className="sr-only">Loading</span>
      <img
        src={logoDark}
        alt="GrooveLog"
        className="h-16 w-auto object-contain"
      />
      <h2 className="mt-5 text-xl font-bold text-navy-900">Loading...</h2>
      <p className="mt-1 text-sm text-slate-600">
        Please wait while we get things ready.
      </p>

      <div
        aria-hidden="true"
        className="mt-5 h-1.5 w-52 overflow-hidden rounded-full bg-gray-300"
      >
        <div className="animate-groovelog-progress h-full w-2/5 rounded-full bg-brand" />
      </div>
    </div>
  );
}