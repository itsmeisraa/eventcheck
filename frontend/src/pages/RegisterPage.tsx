import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { UserPlus } from "lucide-react";
import { ErrorBanner } from "../components/ErrorBanner";
import { PublicNavbar } from "../components/PublicNavbar";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../services/apiClient";
import { THEME_TOKENS } from "../theme/colors";
import { roleHome } from "../utils/roles";

export function RegisterPage() {
  const { user, loading, register } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && user && !submitting) {
      navigate(roleHome(user.role), { replace: true });
    }
  }, [loading, user, submitting, navigate]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    if (fullName.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const created = await register(fullName.trim(), email.trim(), password);
      navigate(roleHome(created.role), { replace: true });
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Could not create your account. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-slate-900 dark:bg-[#0B1324] dark:text-slate-100">
      <PublicNavbar />
      <div className={THEME_TOKENS.spacing.page}>
        <div className="mx-auto flex max-w-md flex-col gap-4">
          <div className={`${THEME_TOKENS.surfaceCard} p-6 sm:p-8`}>
            <div className="text-center">
              <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                Create your account
              </h1>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Student accounts can reserve one free pass per ESTIN club event.
              </p>
            </div>

            {error && (
              <div className="mt-5">
                <ErrorBanner message={error} />
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="register-name"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Full name
                </label>
                <input
                  id="register-name"
                  type="text"
                  autoComplete="name"
                  required
                  minLength={2}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your full name"
                  className={`${THEME_TOKENS.inputBase} px-4 py-2.5`}
                />
              </div>

              <div>
                <label
                  htmlFor="register-email"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Email
                </label>
                <input
                  id="register-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@estin.dz"
                  className={`${THEME_TOKENS.inputBase} px-4 py-2.5`}
                />
              </div>

              <div>
                <label
                  htmlFor="register-password"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Password
                </label>
                <input
                  id="register-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className={`${THEME_TOKENS.inputBase} px-4 py-2.5`}
                />
              </div>

              <div>
                <label
                  htmlFor="register-confirm"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Confirm password
                </label>
                <input
                  id="register-confirm"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat your password"
                  className={`${THEME_TOKENS.inputBase} px-4 py-2.5`}
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className={`w-full px-4 py-2.5 text-sm ${THEME_TOKENS.primaryButton}`}
              >
                <UserPlus className="h-4 w-4" />
                {submitting ? "Creating account..." : "Create account"}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-600 dark:text-slate-400">
              Already have an account?{" "}
              <Link
                to="/login"
                className="font-semibold text-[#1D4ED8] hover:underline dark:text-blue-400"
              >
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
