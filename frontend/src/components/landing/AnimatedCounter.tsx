import { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "framer-motion";

interface AnimatedCounterProps {
  value: number;
  label?: string;
  accentColor?: string;
}

export function AnimatedCounter({ value, label, accentColor = "#14B8A0" }: AnimatedCounterProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const spanRef = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(label ? ref : spanRef, { once: true, margin: "-20px" });
  const reduceMotion = useReducedMotion();
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!inView) return;
    if (reduceMotion || value <= 0) {
      setDisplay(value);
      return;
    }

    const duration = 800;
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

  if (!label) {
    return (
      <span ref={spanRef} className="tabular-nums">
        {display.toLocaleString()}
      </span>
    );
  }

  return (
    <div
      ref={ref}
      className="rounded-xl border border-[#E8DFCB] bg-[#FBF5E9] px-4 py-3 dark:border-[#232C4D] dark:bg-[#0B1020]"
    >
      <div
        className="font-display text-2xl font-bold tabular-nums sm:text-3xl"
        style={{ color: accentColor }}
      >
        {display.toLocaleString()}
      </div>
      <div className="mt-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#5D6485] dark:text-[#98A3C7]">
        {label}
      </div>
    </div>
  );
}
