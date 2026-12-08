import { Link } from "react-router-dom";
import { AlertTriangle } from "lucide-react";

interface GenericErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
}

export default function GenericErrorState({
  title = "Something went wrong",
  message = "We couldn't complete your request due to a temporary server or network issue.",
  onRetry,
}: GenericErrorStateProps) {
  return (
    <section className="flex min-h-[55vh] flex-col items-center justify-center px-4 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
        <AlertTriangle size={28} />
      </div>
      <h2 className="text-2xl font-bold text-navy-950">{title}</h2>
      <p className="mt-2 max-w-md text-sm text-slate-500">{message}</p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-dark"
          >
            Try again
          </button>
        )}
        <Link
          to="/"
          className="rounded-lg border border-gray-300 bg-white px-5 py-2.5 text-sm font-semibold text-navy-900 transition hover:bg-gray-50"
        >
          Back to Home
        </Link>
      </div>
    </section>
  );
}