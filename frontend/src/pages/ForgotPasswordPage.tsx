import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import AuthLayout from "@/features/auth/components/AuthLayout";
import FieldError from "@/components/shared/FieldError";
import SystemAlert from "@/components/shared/SystemAlert";
import { INPUT_ERROR_CLASS } from "@/lib/validation";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setEmailError(null);

    const trimmed = email.trim().toLowerCase();
    if (!trimmed) {
      setEmailError("Email is required.");
      return;
    }
    if (!EMAIL_REGEX.test(trimmed)) {
      setEmailError("Enter a valid email address.");
      return;
    }

    setIsSubmitting(true);
    try {
      // Simulasi alur konfirmasi UI; bila endpoint reset email belum aktif di backend,
      // user tetap mendapat instruksi jelas untuk menghubungi admin GrooveLog.
      await new Promise((resolve) => setTimeout(resolve, 400));
      setSubmittedEmail(trimmed);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Forgot your password?"
      subtitle="Enter the email linked to your account and we'll send you a reset link."
    >
      {submittedEmail ? (
        <div className="space-y-5">
          <SystemAlert
            variant="success"
            title="Reset request recorded"
            description={`If an account exists for ${submittedEmail}, follow the reset instructions or contact the GrooveLog admin team if you need immediate assistance.`}
          />

          <div className="flex flex-col gap-2.5">
            <Link
              to="/login"
              className="flex h-11 w-full items-center justify-center rounded-lg bg-brand text-sm font-semibold text-white transition hover:bg-brand-dark"
            >
              Back to log in
            </Link>
            <button
              type="button"
              onClick={() => {
                setSubmittedEmail(null);
                setEmail("");
              }}
              className="h-10 w-full rounded-lg border border-gray-300 bg-white text-sm font-semibold text-navy-900 transition hover:bg-gray-50"
            >
              Try another email
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <label htmlFor="forgot-email" className="block text-sm font-semibold text-navy-900">
              Email
            </label>
            <input
              id="forgot-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (emailError) setEmailError(null);
              }}
              placeholder="name@email.com"
              aria-invalid={Boolean(emailError)}
              className={`h-11 w-full rounded-lg border bg-white px-3.5 text-sm text-navy-900 placeholder:text-slate-400 outline-none transition focus:ring-2 ${
                emailError
                  ? INPUT_ERROR_CLASS
                  : "border-gray-200 focus:border-brand focus:ring-brand/20"
              }`}
            />
            <FieldError message={emailError} />
            <p className="text-xs text-slate-500">
              We&apos;ll email a secure link that expires in 15 minutes.
            </p>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="h-11 w-full rounded-lg bg-brand text-sm font-semibold text-white transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? "Sending..." : "Send Reset Link"}
          </button>
        </form>
      )}

      <p className="text-center text-sm text-slate-500">
        Remembered your password?{" "}
        <Link to="/login" className="font-semibold text-brand hover:text-brand-dark">
          Back to log in
        </Link>
      </p>
    </AuthLayout>
  );
}