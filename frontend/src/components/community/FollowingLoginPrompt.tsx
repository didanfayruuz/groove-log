import { Link, useLocation } from "react-router-dom";

export default function FollowingLoginPrompt() {
  const location = useLocation();

  return (
    <div className="rounded-xl border border-gray-300 bg-white p-8 text-center shadow-sm">
      <h2 className="text-lg font-bold text-navy-900">
        Log in to see activity from people you follow
      </h2>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
        Follow music curators and friends to keep up with their latest album
        reviews and collection logs.
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-3">
        <Link
          to="/login"
          state={{ from: location }}
          className="rounded-lg bg-brand px-5 py-2 text-sm font-semibold text-white hover:bg-brand-dark"
        >
          Log in
        </Link>
        <Link
          to="/register"
          state={{ from: location }}
          className="rounded-lg border border-gray-300 bg-white px-5 py-2 text-sm font-semibold text-navy-900 hover:bg-page"
        >
          Create account
        </Link>
      </div>
    </div>
  );
}