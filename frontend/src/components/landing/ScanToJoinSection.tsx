import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { QRCodeSVG } from "qrcode.react";
import { ArrowRight, LogIn, UserPlus } from "lucide-react";
import { THEME_TOKENS } from "../../theme/colors";

export function ScanToJoinSection() {
  const reduceMotion = useReducedMotion();
  const joinUrl =
    typeof window !== "undefined" ? `${window.location.origin}/events` : "https://estin.dz";

  return (
    <section className="border-t border-slate-200/80 py-16 sm:py-20 dark:border-slate-800">
      <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
        <motion.div
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
          whileInView={reduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.45 }}
          className={`flex flex-col items-center p-8 sm:p-12 ${THEME_TOKENS.surfaceCard}`}
        >
          <span className="rounded-full bg-blue-50 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#1D4ED8] dark:bg-blue-500/15 dark:text-blue-300">
            Scan to Join
          </span>
          <h2 className="font-display mt-3 text-3xl font-bold text-slate-900 sm:text-4xl dark:text-white">
            Ready for the next ESTIN event?
          </h2>
          <p className="mt-2 max-w-md text-sm text-slate-600 dark:text-slate-300">
            Scan this QR on your phone to browse upcoming events, or sign in right now.
          </p>

          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <QRCodeSVG value={joinUrl} size={160} level="M" includeMargin={false} />
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link to="/login" className={`px-6 py-2.5 text-sm ${THEME_TOKENS.primaryButton}`}>
              <LogIn className="h-4 w-4" />
              Sign In
            </Link>
            <Link
              to="/login?mode=register"
              className={`px-6 py-2.5 text-sm ${THEME_TOKENS.secondaryButton}`}
            >
              <UserPlus className="h-4 w-4" />
              Register Free
            </Link>
            <Link
              to="/events"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-[#1D4ED8] hover:underline dark:text-blue-400"
            >
              Browse Events
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
