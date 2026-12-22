import { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "framer-motion";

interface AnimatedCounterProps {
  value: number;
  label: string;
  accentColor?: string;
}

export function AnimatedCounter({ value, label, accentColor = "#22d3ee" }: AnimatedCounterProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const reduceMotion = useReducedMotion();
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!inView) return;
    if (reduceMotion || value <= 0) {
      setDisplay(value);
      return;
    }

    const duration = 900;
    const start = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(eased * value));
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, value, reduceMotion]);

  return (
    <div
      ref={ref}
      className="rounded-2xl border border-cyan-500/20 bg-white/80 px-4 py-3 backdrop-blur-md dark:border-cyan-400/20 dark:bg-[#0b182a]/80"
    >
      <div
        className="font-display text-2xl font-black tabular-nums sm:text-3xl"
        style={{ color: accentColor }}
      >
        {display}
      </div>
      <div className="mt-0.5 text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
        {label}
      </div>
    </div>
  );
}
