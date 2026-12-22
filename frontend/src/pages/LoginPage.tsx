import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff, LogIn, ShieldCheck, Ticket, UserCog } from "lucide-react";
import { EditorialBackdrop } from "../components/EditorialBackdrop";
import { ErrorBanner } from "../components/ErrorBanner";
import { BrandLockup } from "../components/EventCheckLogo";
import { FadeContent } from "../components/FadeContent";
import { PublicNavbar } from "../components/PublicNavbar";
import { useToast } from "../components/ToastProvider";
import { useAuth } from "../context/AuthContext";
import { USE_MOCK } from "../services/api";
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "../services/mock/mockData";
import { getClubColor, THEME_TOKENS } from "../theme/colors";
import { roleHome } from "../utils/roles";

export function LoginPage() {
  const { user, loading, login } = useAuth();
  const { toast } = useToast();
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
      toast(`Welcome back, ${loggedIn.full_name}`, "success");
      navigate(from || roleHome(loggedIn.role), { replace: true });
    } catch (err) {
      const message =
        err && typeof err === "object" && "message" in err && typeof err.message === "string"
          ? err.message
          : "Could not sign in. Please check your credentials and try again.";
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const applyDemoAccount = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword(DEMO_PASSWORD);
    setError(null);
  };

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#FBF6EC] text-[#0F1B44] dark:bg-[#0B1020] dark:text-[#EAF0FF]">
      <PublicNavbar />

      {/* Clean warm-cream editorial backdrop matching landing page */}
      <div className="relative flex min-h-[calc(100vh-4rem)] items-center justify-center px-3.5 py-8 sm:px-6 sm:py-10">
        <EditorialBackdrop variant="auth" />

        <FadeContent
          effect="fade"
          duration={0.45}
          trigger="mount"
          className="relative z-10 grid w-full max-w-4xl grid-cols-1 gap-5 sm:gap-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-start"
        >
          {/* Login card */}
          <div className="overflow-hidden rounded-[20px] border border-[#E8DFCB]/90 bg-white/95 shadow-[0_20px_50px_rgba(15,27,68,0.08)] backdrop-blur-sm dark:border-[#232C4D] dark:bg-[#131A33]/95 dark:shadow-[0_24px_60px_rgba(0,0,0,0.4)]">
            <div className="flex h-2 w-full">
              <div className="flex-1 bg-[#14205B]" />
              <div className="w-24 bg-[#0A9B7E]" />
            </div>
            <div className="p-6 sm:p-8">
              <div className="flex flex-col items-center text-center">
                <BrandLockup size={32} showSubtitle />
                <h1 className="mt-5 font-display text-2xl font-bold tracking-tight text-[#0F1B44] dark:text-[#EAF0FF]">
                  Sign in to EventCheck
                </h1>
                <p className="mt-1.5 text-sm text-[#535D7C] dark:text-[#98A3C7]">
                  Reserve free passes, track club budgets, and scan tickets at the door.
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
                    className="mb-1.5 block text-xs font-semibold text-[#0F1B44] dark:text-[#EAF0FF]"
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
                    className={`${THEME_TOKENS.inputBase} px-3.5 py-2.5`}
                  />
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="mb-1.5 block text-xs font-semibold text-[#0F1B44] dark:text-[#EAF0FF]"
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
                      placeholder="Enter your password"
                      className={`${THEME_TOKENS.inputBase} px-3.5 py-2.5 pr-11`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#535D7C] transition hover:text-[#0F1B44] dark:text-[#98A3C7] dark:hover:text-[#EAF0FF]"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <label className="flex cursor-pointer items-center gap-2 text-xs text-[#535D7C] dark:text-[#98A3C7]">
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="h-4 w-4 rounded border-[#E8DFCB] accent-[#14205B] dark:border-[#232C4D] dark:accent-[#8FA2FF]"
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

              <p className="mt-6 text-center text-sm text-[#535D7C] dark:text-[#98A3C7]">
                New to EventCheck?{" "}
                <Link
                  to="/register"
                  className="font-semibold text-[#0A9B7E] hover:underline dark:text-[#2DD4B5]"
                >
                  Create a participant account
                </Link>
              </p>
            </div>
          </div>

          {/* Demo accounts panel (mock mode only) */}
          {USE_MOCK ? (
            <div className="overflow-hidden rounded-[20px] border border-[#E8DFCB]/90 bg-white/95 shadow-[0_16px_40px_rgba(15,27,68,0.06)] backdrop-blur-sm dark:border-[#232C4D] dark:bg-[#131A33]/92 dark:shadow-[0_20px_50px_rgba(0,0,0,0.35)]">
              <div className="h-1.5 w-full bg-[#0A9B7E]" />
              <div className="p-5 sm:p-6">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-sm font-bold text-[#0F1B44] dark:text-[#EAF0FF]">
                    Demo accounts
                  </h2>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E8DFCB] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#0A9B7E] shadow-xs dark:border-[#232C4D] dark:bg-[#0B1020] dark:text-[#2DD4B5]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#0A9B7E] dark:bg-[#2DD4B5]" />
                    Mock mode
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-[#535D7C] dark:text-[#98A3C7]">
                  Click any account to fill the form. Shared password:{" "}
                  <code className="rounded border border-[#E8DFCB] bg-[#FBF6EC] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#0F1B44] dark:border-[#232C4D] dark:bg-[#0B1020] dark:text-[#EAF0FF]">
                    {DEMO_PASSWORD}
                  </code>
                </p>

                <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
                  {DEMO_ACCOUNTS.map((acct) => {
                    const isActive = email.toLowerCase() === acct.email.toLowerCase();
                    const clubColor = acct.club ? getClubColor(acct.club) : null;
                    const RoleIcon =
                      acct.role === "ADMIN"
                        ? ShieldCheck
                        : acct.role === "ORGANIZER"
                          ? UserCog
                          : Ticket;
                    return (
                      <button
                        key={acct.email}
                        type="button"
                        onClick={() => applyDemoAccount(acct.email)}
                        className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition ${
                          isActive
                            ? "border-[#0A9B7E] bg-white shadow-[0_4px_14px_rgba(10,155,126,0.12)] dark:border-[#2DD4B5] dark:bg-[#0B1020] dark:shadow-none"
                            : "border-[#E8DFCB] bg-white hover:border-[#14205B]/35 dark:border-[#232C4D] dark:bg-[#0B1020] dark:hover:border-[#8FA2FF]/40"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white shadow-xs"
                            style={{
                              backgroundColor:
                                clubColor || (acct.role === "ADMIN" ? "#14205B" : "#0A9B7E"),
                            }}
                          >
                            <RoleIcon className="h-3.5 w-3.5" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-[#0F1B44] dark:text-[#EAF0FF]">
                              {acct.label}
                            </p>
                            <p className="truncate text-[11px] text-[#535D7C] dark:text-[#98A3C7]">
                              {acct.email}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wide text-[#535D7C] dark:text-[#98A3C7]">
                          {acct.role === "PARTICIPANT" ? "Student" : acct.role}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="overflow-hidden rounded-[20px] border border-[#E8DFCB] bg-white/95 text-[#0F1B44] shadow-[0_16px_40px_rgba(15,27,68,0.06)] dark:border-[#232C4D] dark:bg-[#131A33]/92 dark:text-[#EAF0FF]">
              <div className="h-1.5 w-full bg-[#0A9B7E]" />
              <div className="p-6">
                <h2 className="font-display text-lg font-bold">Campus ticketing, made simple</h2>
                <p className="mt-2 text-sm text-[#535D7C] dark:text-[#98A3C7]">
                  Every event hosted by ByteCraft, Nexus, SOAI, LDC, ORIGO, and RASA is free.
                  Reserve one seat, show your QR pass at the door, and enjoy the session.
                </p>
              </div>
            </div>
          )}
        </FadeContent>
      </div>
    </div>
  );
}
