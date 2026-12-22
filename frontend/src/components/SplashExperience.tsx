import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Server } from "lucide-react";
import { api, USE_MOCK } from "../services/api";
import { ESTIN_LOGO, PRODUCT_NAME, PRODUCT_SUBTITLE } from "../theme/colors";
import { AnimatedEventCheckMark } from "./EventCheckLogo";

interface SplashExperienceProps {
  onComplete: () => void;
}

/**
 * Branded intro screen:
 * - Animated EventCheck logo (QR squares assemble, then teal check pops) + progress line
 * - Max ~1.6s in mock mode
 * - In live mode (VITE_USE_MOCK=false), polls GET /health with a friendly waking message
 */
export function SplashExperience({ onComplete }: SplashExperienceProps) {
  const reduceMotion = useReducedMotion();
  const [progress, setProgress] = useState(18);
  const [waking, setWaking] = useState(false);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const start = Date.now();

    const finish = () => {
      if (cancelled) return;
      setProgress(100);
      setExiting(true);
      window.setTimeout(
        () => {
          if (!cancelled) onComplete();
        },
        reduceMotion ? 60 : 380,
      );
    };

    if (USE_MOCK || reduceMotion) {
      const t1 = window.setTimeout(() => !cancelled && setProgress(62), 360);
      const t2 = window.setTimeout(() => !cancelled && setProgress(100), 820);
      const t3 = window.setTimeout(finish, reduceMotion ? 220 : 1250);
      return () => {
        cancelled = true;
        window.clearTimeout(t1);
        window.clearTimeout(t2);
        window.clearTimeout(t3);
      };
    }

    const slowTimer = window.setTimeout(() => {
      if (!cancelled) setWaking(true);
    }, 2000);

    const progInterval = window.setInterval(() => {
      setProgress((p) => (p >= 90 ? p : p + 9));
    }, 300);

    const poll = async () => {
      while (!cancelled) {
        try {
          await api.getHealth();
          const elapsed = Date.now() - start;
          window.setTimeout(finish, Math.max(0, 950 - elapsed));
          return;
        } catch {
          await new Promise((r) => window.setTimeout(r, 1500));
          if (Date.now() - start > 8000) {
            finish();
            return;
          }
        }
      }
    };

    void poll();
    return () => {
      cancelled = true;
      window.clearTimeout(slowTimer);
      window.clearInterval(progInterval);
    };
  }, [onComplete, reduceMotion]);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      animate={exiting ? { opacity: 0, y: reduceMotion ? 0 : -18 } : { opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0.08 : 0.36, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#FBF6EC] px-4 text-[#0F1B44] dark:bg-[#0B1020] dark:text-[#EAF0FF]"
    >
      <div className="flex w-full max-w-full flex-col items-center">
        <AnimatedEventCheckMark size={84} />
        <div className="mt-5 flex max-w-full flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5">
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
            {PRODUCT_NAME}
          </h1>
          <span
            className="hidden h-5 w-px bg-[#E8DFCB] sm:block dark:bg-[#232C4D]"
            aria-hidden="true"
          />
          <span className="text-xs font-medium text-[#535D7C] sm:text-sm dark:text-[#98A3C7]">
            {PRODUCT_SUBTITLE}
          </span>
          <img
            src={ESTIN_LOGO}
            alt="ESTIN logo"
            className="h-6 w-6 rounded-md bg-white p-0.5 object-contain sm:h-7 sm:w-7"
          />
        </div>

        {/* Minimal progress line */}
        <div className="mt-7 h-1 w-52 max-w-[70vw] overflow-hidden rounded-full bg-[#E8DFCB] dark:bg-[#232C4D]">
          <motion.div
            className="h-full rounded-full bg-[#14B8A0] dark:bg-[#2DD4B5]"
            initial={{ width: "12%" }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.35, ease: "easeOut" }}
          />
        </div>

        {waking && (
          <p className="mt-4 inline-flex items-center gap-2 text-xs font-medium text-[#5D6485] dark:text-[#98A3C7]">
            <Server className="h-3.5 w-3.5 text-[#0B8F78] dark:text-[#2DD4B5]" />
            Waking up the server, just a moment...
          </p>
        )}
      </div>
    </motion.div>
  );
}
