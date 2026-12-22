import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Building2, GraduationCap, UserPlus } from "lucide-react";
import { EditorialBackdrop } from "../components/EditorialBackdrop";
import { ErrorBanner } from "../components/ErrorBanner";
import { BrandLockup } from "../components/EventCheckLogo";
import { FadeContent } from "../components/FadeContent";
import { PublicNavbar } from "../components/PublicNavbar";
import { useToast } from "../components/ToastProvider";
import { useAuth } from "../context/AuthContext";
import { THEME_TOKENS } from "../theme/colors";
import { roleHome } from "../utils/roles";

export function RegisterPage() {
  const { user, loading, register } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [isEstin, setIsEstin] = useState(true);
  const [institution, setInstitution] = useState("");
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
    if (!isEstin && institution.trim().length < 2) {
      setError("Please enter your university or institution.");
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
      const created = await register(fullName.trim(), email.trim(), password, {
        is_estin: isEstin,
        institution: isEstin ? "ESTIN Amizour" : institution.trim(),
      });
      toast(`Account created for ${created.full_name}`, "success");
      navigate(roleHome(created.role), { replace: true });
    } catch (err) {
      const message =
        err && typeof err === "object" && "message" in err && typeof err.message === "string"
          ? err.message
          : "Could not create your account. Please try again.";
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#FBF6EC] text-[#0F1B44] dark:bg-[#0B1020] dark:text-[#EAF0FF]">
      <PublicNavbar />

      <div className="relative flex min-h-[calc(100vh-4rem)] items-center justify-center px-3.5 py-8 sm:px-6 sm:py-10">
        <EditorialBackdrop variant="auth" />

        <FadeContent
          effect="fade"
          duration={0.45}
          trigger="mount"
          className="relative z-10 w-full max-w-md overflow-hidden rounded-[20px] border border-[#E8DFCB]/90 bg-white/95 shadow-[0_20px_50px_rgba(15,27,68,0.08)] backdrop-blur-sm dark:border-[#232C4D] dark:bg-[#131A33]/95 dark:shadow-[0_24px_60px_rgba(0,0,0,0.4)]"
        >
          <div className="flex h-2 w-full">
            <div className="flex-1 bg-[#14205B]" />
            <div className="w-24 bg-[#0A9B7E]" />
          </div>
          <div className="p-6 sm:p-8">
            <div className="flex flex-col items-center text-center">
              <BrandLockup size={32} showSubtitle />
              <h1 className="mt-5 font-display text-2xl font-bold tracking-tight text-[#0F1B44] dark:text-[#EAF0FF]">
                Create your account
              </h1>
              <p className="mt-1.5 text-sm text-[#535D7C] dark:text-[#98A3C7]">
                New accounts start as participant passes. Open to ESTIN and visiting students.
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
                  className="mb-1.5 block text-xs font-semibold text-[#0F1B44] dark:text-[#EAF0FF]"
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
                  placeholder="Amine Bensalem"
                  className={`${THEME_TOKENS.inputBase} px-3.5 py-2.5`}
                />
              </div>

              <div>
                <label
                  htmlFor="register-email"
                  className="mb-1.5 block text-xs font-semibold text-[#0F1B44] dark:text-[#EAF0FF]"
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
                  placeholder={isEstin ? "you@estin.dz" : "you@university.dz"}
                  className={`${THEME_TOKENS.inputBase} px-3.5 py-2.5`}
                />
              </div>

              {/* I study at ESTIN toggle */}
              <div className="border-y border-[#E8DFCB] py-3.5 dark:border-[#232C4D]">
                <button
                  type="button"
                  role="switch"
                  aria-checked={isEstin}
                  onClick={() => setIsEstin((v) => !v)}
                  className="flex w-full items-center justify-between gap-3 text-left"
                >
                  <span className="flex items-center gap-2 text-xs font-semibold text-[#0F1B44] dark:text-[#EAF0FF]">
                    {isEstin ? (
                      <GraduationCap className="h-4 w-4 text-[#0A9B7E] dark:text-[#2DD4B5]" />
                    ) : (
                      <Building2 className="h-4 w-4 text-[#D98A0B]" />
                    )}
                    I study at ESTIN
                  </span>
                  <span
                    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                      isEstin ? "bg-[#0A9B7E] dark:bg-[#2DD4B5]" : "bg-[#E8DFCB] dark:bg-[#232C4D]"
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform ${
                        isEstin ? "translate-x-[18px]" : "translate-x-1"
                      }`}
                    />
                  </span>
                </button>

                {!isEstin && (
                  <div className="mt-3">
                    <label
                      htmlFor="register-institution"
                      className="mb-1 block text-xs font-semibold text-[#0F1B44] dark:text-[#EAF0FF]"
                    >
                      Institution <span className="text-[#D6423A]">*</span>
                    </label>
                    <input
                      id="register-institution"
                      type="text"
                      required
                      minLength={2}
                      value={institution}
                      onChange={(e) => setInstitution(e.target.value)}
                      placeholder="e.g. Université de Béjaïa, ESI Algiers"
                      className={`${THEME_TOKENS.inputBase} px-3.5 py-2`}
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="register-password"
                    className="mb-1.5 block text-xs font-semibold text-[#0F1B44] dark:text-[#EAF0FF]"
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
                    placeholder="Min. 8 chars"
                    className={`${THEME_TOKENS.inputBase} px-3.5 py-2.5`}
                  />
                </div>

                <div>
                  <label
                    htmlFor="register-confirm"
                    className="mb-1.5 block text-xs font-semibold text-[#0F1B44] dark:text-[#EAF0FF]"
                  >
                    Confirm
                  </label>
                  <input
                    id="register-confirm"
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat password"
                    className={`${THEME_TOKENS.inputBase} px-3.5 py-2.5`}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className={`w-full px-4 py-2.5 text-sm ${THEME_TOKENS.primaryButton}`}
              >
                <UserPlus className="h-4 w-4" />
                {submitting ? "Creating account..." : "Create participant account"}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-[#535D7C] dark:text-[#98A3C7]">
              Already have an account?{" "}
              <Link
                to="/login"
                className="font-semibold text-[#0A9B7E] hover:underline dark:text-[#2DD4B5]"
              >
                Sign in
              </Link>
            </p>
          </div>
        </FadeContent>
      </div>
    </div>
  );
}
