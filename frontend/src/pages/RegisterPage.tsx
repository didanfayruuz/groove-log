import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import AuthLayout from "@/features/auth/components/AuthLayout";
import { ApiError } from "@/services/api";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getApiErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof ApiError) {
    if (Array.isArray(err.details) && err.details.length > 0) {
      const firstDetail = err.details[0] as { message?: unknown } | undefined;
      if (typeof firstDetail?.message === "string" && firstDetail.message.trim()) {
        return firstDetail.message;
      }
    }
    return err.message;
  }
  return fallback;
}

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const normalizedUsername = username.trim().toLowerCase();
    const normalizedEmail = email.trim().toLowerCase();

    if (normalizedUsername.length < 3 || normalizedUsername.length > 30) {
      setError("Username harus antara 3 hingga 30 karakter.");
      return;
    }
    if (!/^[a-z0-9_]+$/.test(normalizedUsername)) {
      setError("Username hanya boleh berisi huruf kecil, angka, dan underscore (_).");
      return;
    }
    if (!normalizedEmail) {
      setError("Email wajib diisi.");
      return;
    }
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      setError("Format email tidak valid.");
      return;
    }
    if (password.length < 8) {
      setError("Password minimal 8 karakter.");
      return;
    }
    if (password.length > 72) {
      setError("Password maksimal 72 karakter.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Konfirmasi password tidak cocok.");
      return;
    }
    if (!agreed) {
      setError("Kamu harus menyetujui Terms and Privacy Policy terlebih dahulu.");
      return;
    }

    setIsSubmitting(true);
    try {
      await register({
        username: normalizedUsername,
        email: normalizedEmail,
        password,
      });
      toast.success("Akun berhasil dibuat!");
      navigate("/", { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, "Terjadi kesalahan saat mendaftar. Coba lagi."));
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass =
    "h-11 w-full rounded-lg border border-gray-200 bg-white px-3.5 text-sm text-navy-900 placeholder:text-slate-400 outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20";

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Your collection, reviews, and wishlist start here."
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {error && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        <div className="space-y-1.5">
          <label htmlFor="register-username" className="block text-sm font-semibold text-navy-900">
            Username
          </label>
          <input
            id="register-username"
            type="text"
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="choose a unique username"
            className={inputClass}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="register-email" className="block text-sm font-semibold text-navy-900">
            Email
          </label>
          <input
            id="register-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@email.com"
            className={inputClass}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="register-password" className="block text-sm font-semibold text-navy-900">
            Password
          </label>
          <div className="relative">
            <input
              id="register-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              maxLength={72}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              className={`${inputClass} pr-10`}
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
          <p className="text-xs text-slate-500">
            Use letters and numbers to keep your account secure.
          </p>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="register-confirm" className="block text-sm font-semibold text-navy-900">
            Confirm password
          </label>
          <div className="relative">
            <input
              id="register-confirm"
              type={showConfirmPassword ? "text" : "password"}
              autoComplete="new-password"
              maxLength={72}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repeat your password"
              className={`${inputClass} pr-10`}
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-navy-900"
            >
              {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-500">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="h-4 w-4 rounded border-gray-300 accent-brand"
          />
          <span>I agree to the Terms and Privacy Policy</span>
        </label>

        <button
          type="submit"
          disabled={isSubmitting}
          className="h-11 w-full rounded-lg bg-brand text-sm font-semibold text-white transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? "Creating account..." : "Create account"}
        </button>
      </form>

      <p className="text-center text-sm text-slate-500">
        Already have an account?{" "}
        <Link to="/login" className="font-semibold text-brand hover:text-brand-dark">
          Log in
        </Link>
      </p>
    </AuthLayout>
  );
}