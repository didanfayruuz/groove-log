import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";

interface GuestLoginPromptModalProps {
  open: boolean;
  actionLabel: string;
  onClose: () => void;
}

export default function GuestLoginPromptModal({
  open,
  actionLabel,
  onClose,
}: GuestLoginPromptModalProps) {
  const location = useLocation();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="guest-prompt-title"
    >
      <div
        className="w-full max-w-sm rounded-2xl border border-gray-200 bg-white p-6 text-center shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="guest-prompt-title" className="text-lg font-bold text-navy-950">
          Log in to {actionLabel}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Reviews, ratings, collection, and wishlist are for members. You can keep browsing the
          catalog without an account.
        </p>

        <div className="mt-5 flex flex-col gap-2.5">
          <Link
            to="/login"
            state={{ from: location }}
            className="inline-flex h-10 w-full items-center justify-center rounded-lg bg-brand text-sm font-semibold text-white transition hover:bg-brand-dark"
          >
            Log in
          </Link>
          <Link
            to="/register"
            state={{ from: location }}
            className="inline-flex h-10 w-full items-center justify-center rounded-lg border border-gray-300 bg-white text-sm font-semibold text-navy-950 transition hover:bg-gray-50"
          >
            Create account
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="mt-1 text-xs font-semibold text-brand transition hover:text-brand-dark"
          >
            Continue browsing
          </button>
        </div>
      </div>
    </div>
  );
}
