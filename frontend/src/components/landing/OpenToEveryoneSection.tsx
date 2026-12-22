import { motion, useReducedMotion } from "framer-motion";
import { Globe2, GraduationCap, ShieldCheck } from "lucide-react";
import { THEME_TOKENS } from "../../theme/colors";

export function OpenToEveryoneSection() {
  const reduceMotion = useReducedMotion();

  return (
    <section className="border-t border-slate-200/80 py-16 sm:py-20 dark:border-slate-800">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <motion.div
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 16 }}
          whileInView={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.45 }}
          className={`grid gap-8 p-8 sm:p-10 lg:grid-cols-2 lg:items-center ${THEME_TOKENS.surfaceCard}`}
        >
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
              <Globe2 className="h-3.5 w-3.5" />
              Open to Everyone
            </span>
            <h2 className="font-display mt-3 text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
              Welcome ESTIN &amp; visiting university students
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Public hackathons, CTFs, and datathons welcome students across Algeria, while internal
              club trips remain reserved for ESTIN students.
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-4 dark:bg-[#0D162B]">
              <GraduationCap className="mt-0.5 h-5 w-5 shrink-0 text-[#1D4ED8] dark:text-blue-400" />
              <div className="text-xs">
                <div className="font-bold text-slate-900 dark:text-white">
                  Fast Student Registration
                </div>
                <div className="mt-0.5 text-slate-600 dark:text-slate-300">
                  Register with your email in seconds and get your digital pass immediately.
                </div>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-4 dark:bg-[#0D162B]">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <div className="text-xs">
                <div className="font-bold text-slate-900 dark:text-white">
                  Backend-Enforced Fair Quotas
                </div>
                <div className="mt-0.5 text-slate-600 dark:text-slate-300">
                  One free seat per student per event — guaranteed under concurrent traffic.
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
