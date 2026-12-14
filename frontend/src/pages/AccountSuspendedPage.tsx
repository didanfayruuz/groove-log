import { useNavigate, useSearchParams } from "react-router-dom";
import { ShieldAlert } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import SystemAlert from "@/components/shared/SystemAlert";

export default function AccountSuspendedPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const isBanned =
    user?.status === "banned" || searchParams.get("status") === "banned";

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <section className="mx-auto flex min-h-[65vh] max-w-lg flex-col items-center justify-center px-4 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-amber-700">
        <ShieldAlert size={28} />
      </div>

      <h1 className="text-2xl font-bold text-navy-950">
        {isBanned ? "Account banned" : "Account suspended"}
      </h1>
      <p className="mt-2 text-sm text-slate-500">
        {user
          ? `Signed in as @${user.username}.`
          : "Access to member features is currently restricted."}
      </p>

      <SystemAlert
        variant={isBanned ? "error" : "warning"}
        title={isBanned ? "Account permanently banned" : "Account suspended"}
        description={
          isBanned
            ? "Your account has been permanently banned, so member access is disabled. Contact the GrooveLog team if you think this is a mistake."
            : "Your account is suspended, so member actions are disabled. Contact the GrooveLog team if you think this is a mistake."
        }
        className="mt-5 w-full text-left"
      />

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {user ? (
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-lg bg-navy-950 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-navy-900"
          >
            Log out
          </button>
        ) : (
          <button
            type="button"
            onClick={() => navigate("/login")}
            className="rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-dark"
          >
            Back to log in
          </button>
        )}
      </div>
    </section>
  );
}