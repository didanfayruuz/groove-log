import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import AuthLayout from "@/features/auth/components/AuthLayout";
import SystemAlert from "@/components/shared/SystemAlert";
import FieldError from "@/components/shared/FieldError";
import { ApiError } from "@/services/api";
import { getApiErrorMessage, INPUT_ERROR_CLASS } from "@/lib/validation";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [accountRestriction, setAccountRestriction] = useState<
    "suspended" | "banned" | null
  >(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setEmailError(null);
    setAccountRestriction(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !password) {
      setError("Email and password are required.");
      return;
    }
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setEmailError("Enter a valid email address.");
      return;
    }

    setIsSubmitting(true);
    try {
      const loggedUser = await login({ email: trimmedEmail, password });
      if (loggedUser.status === "suspended" || loggedUser.status === "banned") {
        navigate(`/suspended?status=${loggedUser.status}`, { replace: true });
        return;
      }

      const isStaff = loggedUser.role === "admin";

      toast.success("Logged in successfully!");
      const state = location.state as {
        from?: { pathname: string; search?: string };
      } | null;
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
      navigate(redirectTo, { replace: true });
    } catch (err) {
      if (
        err instanceof ApiError &&
        (err.code === "ACCOUNT_BANNED" ||
          (err.code !== "ACCOUNT_SUSPENDED" && /ban|blokir/i.test(err.message)))
      ) {
        setAccountRestriction("banned");
        setError(
          "Your account has been permanently banned, so member access is disabled. Contact the GrooveLog team if you think this is a mistake."
        );
      } else if (
        err instanceof ApiError &&
        (err.code === "ACCOUNT_SUSPENDED" || /suspend|tangguh/i.test(err.message))
      ) {
        setAccountRestriction("suspended");
        setError(
          "Your account is suspended, so member actions are disabled. Contact the GrooveLog team if you think this is a mistake."
        );
      } else {
        setError(
          getApiErrorMessage(
            err,
            "Email or password is incorrect. Please try again."
          )
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const baseInputClass =
    "h-11 w-full rounded-lg border bg-white px-3.5 text-sm text-navy-900 placeholder:text-slate-400 outline-none transition focus:ring-2";

  return (
    <AuthLayout
      title="Welcome back!"
      subtitle="Your collection, reviews, and wishlist are waiting"
      disableAutoRedirect={isSubmitting}
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {error && (
          <SystemAlert
            variant={accountRestriction === "suspended" ? "warning" : "error"}
            title={
              accountRestriction === "banned"
                ? "Account banned"
                : accountRestriction === "suspended"
                  ? "Account suspended"
                  : "Login failed"
            }
            description={error}
            actionLabel={accountRestriction ? "Details" : undefined}
            actionTo={accountRestriction ? `/suspended?status=${accountRestriction}` : undefined}
          />
        )}

        <div className="space-y-1.5">
          <label
            htmlFor="login-email"
            className="block text-sm font-semibold text-navy-900"
          >
            Email
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (emailError) setEmailError(null);
            }}
            placeholder="name@email.com"
            className={`${baseInputClass} ${
              emailError || (error && !accountRestriction)
                ? INPUT_ERROR_CLASS
                : "border-gray-200 focus:border-brand focus:ring-brand/20"
            }`}
          />
          <FieldError message={emailError} />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="login-password"
            className="block text-sm font-semibold text-navy-900"
          >
            Password
          </label>
          <div className="relative">
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              maxLength={72}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              className={`${baseInputClass} pr-10 ${
                error && !accountRestriction
                  ? INPUT_ERROR_CLASS
                  : "border-gray-200 focus:border-brand focus:ring-brand/20"
              }`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-navy-900"
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between pt-0.5 text-sm">
          <label className="flex cursor-pointer items-center gap-2 text-slate-500">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-4 w-4 rounded border-gray-300 accent-brand"
            />
            <span>Remember me</span>
          </label>

          <Link
            to="/forgot-password"
            className="font-medium text-brand hover:text-brand-dark"
          >
            Forgot password?
          </Link>
        </div>

        <div className="pt-1">
          <button
            type="submit"
            disabled={isSubmitting}
            className="h-11 w-full rounded-lg bg-brand text-sm font-semibold text-white transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? "Logging in..." : "Log in"}
          </button>
        </div>
      </form>

      <p className="text-left text-sm text-slate-500">
        New to GrooveLog?{" "}
        <Link
          to="/register"
          className="font-semibold text-brand hover:text-brand-dark"
        >
          Sign up now
        </Link>
      </p>
    </AuthLayout>
  );
}