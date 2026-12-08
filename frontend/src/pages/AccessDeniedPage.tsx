import { Link } from "react-router-dom";

export default function AccessDeniedPage() {
  return (
    <section className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
      <p className="text-7xl font-extrabold tracking-tight text-brand sm:text-8xl">403</p>
      <h1 className="mt-3 text-2xl font-bold text-navy-950 sm:text-3xl">Access denied</h1>
      <p className="mt-2 max-w-md text-sm text-slate-500">
        You don&apos;t have permission to open this page. The admin area is only available to Admin
        and Moderator accounts.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/"
          className="rounded-lg bg-navy-950 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-navy-900"
        >
          Back to home
        </Link>
        <Link
          to="/library"
          className="rounded-lg border border-gray-300 bg-white px-5 py-2.5 text-sm font-semibold text-navy-900 transition hover:bg-gray-50"
        >
          Go to My Library
        </Link>
      </div>
    </section>
  );
}