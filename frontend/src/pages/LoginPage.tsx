import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff, LogIn } from "lucide-react";
import { ErrorBanner } from "../components/ErrorBanner";
import { PublicNavbar } from "../components/PublicNavbar";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../services/apiClient";
import { THEME_TOKENS } from "../theme/colors";
import { roleHome } from "../utils/roles";

export function LoginPage() {
  const { user, loading, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && user && !submitting) {
      navigate(from || roleHome(user.role), { replace: true });
    }
  }, [loading, user, submitting, from, navigate]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      const loggedIn = await login(email.trim(), password, remember);
      navigate(from || roleHome(loggedIn.role), { replace: true });
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Could not sign in. Please check your credentials and try again.",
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
                Welcome back
              </h1>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Sign in to reserve passes, manage events and scan check-ins.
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
                  htmlFor="login-email"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Email
                </label>
                <input
                  id="login-email"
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
                  htmlFor="login-password"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className={`${THEME_TOKENS.inputBase} px-4 py-2.5 pr-11`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-[#1D4ED8] focus:ring-blue-500/40 dark:border-slate-600"
                />
                Keep me signed in on this device
              </label>

              <button
                type="submit"
                disabled={submitting}
                className={`w-full px-4 py-2.5 text-sm ${THEME_TOKENS.primaryButton}`}
              >
                <LogIn className="h-4 w-4" />
                {submitting ? "Signing in..." : "Sign in"}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-600 dark:text-slate-400">
              New to EventTracker?{" "}
              <Link
                to="/register"
                className="font-semibold text-[#1D4ED8] hover:underline dark:text-blue-400"
              >
                Create a student account
              </Link>
            </p>
          </div>

          <p className="text-center text-xs text-slate-500 dark:text-slate-400">
            <Link to="/" className="font-medium hover:text-[#1D4ED8] dark:hover:text-blue-400">
              Back to home
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
