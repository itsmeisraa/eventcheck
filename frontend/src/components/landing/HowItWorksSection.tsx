import { motion, useReducedMotion } from "framer-motion";
import { CalendarCheck2, QrCode, ScanLine } from "lucide-react";
import { THEME_TOKENS } from "../../theme/colors";

const STEPS = [
  {
    num: "01",
    title: "Reserve Your Free Seat",
    desc: "Pick an ESTIN club event and lock your spot atomically — one free ticket per student, zero overbooking.",
    icon: CalendarCheck2,
  },
  {
    num: "02",
    title: "Get Your Signed Pass",
    desc: "Receive an HMAC-SHA256 signed QR pass instantly in My Tickets. No secret ever leaves the server.",
    icon: QrCode,
  },
  {
    num: "03",
    title: "Scan at the Door",
    desc: "Club officers scan your QR with instant server-clock verification — duplicate scans are blocked automatically.",
    icon: ScanLine,
  },
];

export function HowItWorksSection() {
  const reduceMotion = useReducedMotion();

  return (
    <section className="border-t border-slate-200/80 py-16 sm:py-20 dark:border-slate-800">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="text-center">
          <span className="rounded-full bg-blue-50 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#1D4ED8] dark:bg-blue-500/15 dark:text-blue-300">
            How It Works
          </span>
          <h2 className="font-display mt-3 text-3xl font-bold text-slate-900 sm:text-4xl dark:text-white">
            From click to check-in in 3 steps
          </h2>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-3">
          {STEPS.map((step, idx) => {
            const Icon = step.icon;
            return (
              <motion.div
                key={step.num}
                initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 16 }}
                whileInView={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4, delay: idx * 0.1 }}
                className={`p-6 ${THEME_TOKENS.surfaceCard}`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-display text-xs font-bold text-[#1D4ED8] dark:text-blue-400">
                    {step.num}
                  </span>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#1D4ED8] dark:bg-blue-500/15 dark:text-blue-300">
                    <Icon className="h-5 w-5" />
                  </div>
                </div>
                <h3 className="font-display mt-4 text-base font-bold text-slate-900 dark:text-white">
                  {step.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {step.desc}
                </p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
