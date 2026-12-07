import { Link } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Skeleton } from "@/components/ui/skeleton";
import heroImg from "@/assets/hero.png";

export default function ExploreHero() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <Skeleton className="h-64 w-full rounded-xl" />;
  }

  // Tampilan hero untuk pengguna yang sudah login
  if (user) {
    const name = user.displayName || user.username;
    return (
      <section className="rounded-xl border border-gray-300 bg-navy-900 p-8 text-white shadow-sm md:p-10">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand">
            Personal Music Journal
          </p>
          <h1 className="text-2xl font-bold md:text-3xl">
            Welcome back, {name}
          </h1>
          <p className="text-sm text-gray-300 md:text-base">
            Pick up where you left off. Manage your physical collection, revisit
            your wishlist, or discover new releases to review.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to="/library"
              className="rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-dark"
            >
              My Library
            </Link>
            <Link
              to="/catalog"
              className="rounded-lg border border-gray-300/40 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20"
            >
              Catalog
            </Link>
          </div>
        </div>
      </section>
    );
  }

  // Tampilan hero untuk guest (belum login)
  return (
    <section className="relative overflow-hidden rounded-xl border border-gray-300 bg-navy-900 text-white shadow-sm">
      <img
        src={heroImg}
        alt="GrooveLog music catalog"
        className="absolute inset-0 h-full w-full object-cover opacity-35"
      />
      <div className="relative z-10 max-w-2xl space-y-4 p-8 md:p-12">
        <h1 className="text-3xl font-bold leading-tight md:text-4xl">
          Track albums you&apos;ve heard. Save those you want to own.
        </h1>
        <p className="text-sm text-gray-200 md:text-base">
          Rate and review records, document specific vinyl or CD editions, and
          explore what fellow music listeners are spinning.
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <Link
            to="/register"
            className="rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-dark"
          >
            Sign up
          </Link>
          <Link
            to="/catalog"
            className="rounded-lg border border-gray-300/40 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20"
          >
            Explore Catalog
          </Link>
        </div>
      </div>
    </section>
  );
}