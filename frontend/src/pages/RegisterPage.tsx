import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import AuthLayout from "@/features/auth/components/AuthLayout";
import SystemAlert from "@/components/shared/SystemAlert";
import FieldError from "@/components/shared/FieldError";
import { getApiErrorMessage, INPUT_ERROR_CLASS } from "@/lib/validation";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_REGEX = /^[a-z0-9_]+$/;

interface RegisterFieldErrors {
  fullName?: string;
  username?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
  agreed?: string;
}

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<RegisterFieldErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const clearFieldError = (field: keyof RegisterFieldErrors) => {
    setFieldErrors((prev) =>
      prev[field] ? { ...prev, [field]: undefined } : prev
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedFullName = fullName.trim();
    const normalizedUsername = username.trim().toLowerCase();
    const normalizedEmail = email.trim().toLowerCase();
    const nextErrors: RegisterFieldErrors = {};

    if (!trimmedFullName) {
      nextErrors.fullName = "Full name is required.";
    } else if (trimmedFullName.length > 60) {
      nextErrors.fullName = "Full name must be at most 60 characters.";
    }

    if (normalizedUsername.length < 3 || normalizedUsername.length > 30) {
      nextErrors.username = "Username must be between 3 and 30 characters.";
    } else if (!USERNAME_REGEX.test(normalizedUsername)) {
      nextErrors.username =
        "Username can only contain lowercase letters, numbers, and underscores (_).";
    }

    if (!normalizedEmail) {
      nextErrors.email = "Email is required.";
    } else if (!EMAIL_REGEX.test(normalizedEmail)) {
      nextErrors.email = "Enter a valid email address.";
    }

    if (password.length < 8) {
      nextErrors.password = "Password must be at least 8 characters.";
    } else if (password.length > 72) {
      nextErrors.password = "Password must be at most 72 characters.";
    }

    if (!confirmPassword) {
      nextErrors.confirmPassword = "Please repeat your password.";
    } else if (password !== confirmPassword) {
      nextErrors.confirmPassword = "Passwords do not match.";
    }

    if (!agreed) {
      nextErrors.agreed =
        "You must agree to the Terms and Privacy Policy to continue.";
    }

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      await register({
        displayName: trimmedFullName,
        username: normalizedUsername,
        email: normalizedEmail,
        password,
      });
      toast.success("Account created successfully!");
      navigate("/", { replace: true });
    } catch (err) {
      setError(
        getApiErrorMessage(err, "Something went wrong while signing up. Please try again.")
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const baseInputClass =
    "h-11 w-full rounded-lg border bg-white px-3.5 text-sm text-navy-900 placeholder:text-slate-400 outline-none transition focus:ring-2";

  const getInputClass = (hasError?: boolean) =>
    `${baseInputClass} ${
      hasError
        ? INPUT_ERROR_CLASS
        : "border-gray-200 focus:border-brand focus:ring-brand/20"
    }`;

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Your collection, reviews, and wishlist start here."
      disableAutoRedirect={isSubmitting}
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {error && (
          <SystemAlert
            variant="error"
            title="Registration failed"
            description={error}
          />
        )}

        <div className="space-y-1.5">
          <label
            htmlFor="register-fullname"
            className="block text-sm font-semibold text-navy-900"
          >
            Full name
          </label>
          <input
            id="register-fullname"
            type="text"
            autoComplete="name"
            maxLength={60}
            value={fullName}
            onChange={(e) => {
              setFullName(e.target.value);
              clearFieldError("fullName");
            }}
            placeholder="Your full name"
            className={getInputClass(Boolean(fieldErrors.fullName))}
          />
          <FieldError message={fieldErrors.fullName ?? null} />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="register-username"
            className="block text-sm font-semibold text-navy-900"
          >
            Username
          </label>
          <input
            id="register-username"
            type="text"
            autoComplete="username"
            maxLength={30}
            value={username}
            onChange={(e) => {
              setUsername(e.target.value);
              clearFieldError("username");
            }}
            placeholder="Choose an unique username"
            className={getInputClass(Boolean(fieldErrors.username))}
          />
          <FieldError message={fieldErrors.username ?? null} />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="register-email"
            className="block text-sm font-semibold text-navy-900"
          >
            Email
          </label>
          <input
            id="register-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              clearFieldError("email");
            }}
            placeholder="name@email.com"
            className={getInputClass(Boolean(fieldErrors.email))}
          />
          <FieldError message={fieldErrors.email ?? null} />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="register-password"
            className="block text-sm font-semibold text-navy-900"
          >
            Password
          </label>
          <div className="relative">
            <input
              id="register-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              maxLength={72}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                clearFieldError("password");
              }}
              placeholder="At least 8 characters"
              className={`${getInputClass(Boolean(fieldErrors.password))} pr-10`}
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
          <FieldError message={fieldErrors.password ?? null} />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="register-confirm"
            className="block text-sm font-semibold text-navy-900"
          >
            Confirm password
          </label>
          <div className="relative">
            <input
              id="register-confirm"
              type={showConfirmPassword ? "text" : "password"}
              autoComplete="new-password"
              maxLength={72}
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                clearFieldError("confirmPassword");
              }}
              placeholder="Repeat your password"
              className={`${getInputClass(Boolean(fieldErrors.confirmPassword))} pr-10`}
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              aria-label={
                showConfirmPassword
                  ? "Hide confirm password"
                  : "Show confirm password"
              }
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-navy-900"
            >
              {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          <FieldError message={fieldErrors.confirmPassword ?? null} />
        </div>

        <div className="space-y-1 pt-0.5">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-500">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => {
                setAgreed(e.target.checked);
                clearFieldError("agreed");
              }}
              className="h-4 w-4 rounded border-gray-300 accent-brand"
            />
            <span>I agree to the Terms and Privacy Policy</span>
          </label>
          <FieldError message={fieldErrors.agreed ?? null} />
        </div>

        <div className="pt-1">
          <button
            type="submit"
            disabled={isSubmitting}
            className="h-11 w-full rounded-lg bg-brand text-sm font-semibold text-white transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? "Creating account..." : "Create account"}
          </button>
        </div>
      </form>

      <p className="text-left text-sm text-slate-500">
        Already have an account?{" "}
        <Link
          to="/login"
          className="font-semibold text-brand hover:text-brand-dark"
        >
          Log in
        </Link>
      </p>
    </AuthLayout>
  );
}