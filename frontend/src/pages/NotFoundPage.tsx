import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <section className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
      <p className="text-7xl font-extrabold tracking-tight text-gold sm:text-8xl">404</p>
      <h1 className="mt-3 text-2xl font-bold text-navy-950 sm:text-3xl">Page not found</h1>
      <p className="mt-2 max-w-md text-sm text-slate-500">
        The album, profile, or page you&apos;re looking for doesn&apos;t exist or may have been
        removed.
      </p>
      <Link
        to="/catalog"
        className="mt-6 rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-dark"
      >
        Back to catalog
      </Link>
    </section>
  );
}