import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { AlertTriangle, ChevronDown } from "lucide-react";
import "./ContextMeter.css";

/**
 * Reusable ContextMeter restyled for EventCheck:
 * - Supports a configurable `unit` prop (e.g., "seats" or "DZD")
 * - Optional formatter function for exact integer DZD strings (zero float math)
 * - Uses lucide-react ChevronDown for collapsible breakdown
 * - Displays an explicit error alert state when usage exceeds limit
 */
export function ContextMeter({
  title = "Capacity",
  limit = 0,
  items = [],
  unit = "seats",
  availableLabel = "Available",
  formatValue,
  defaultOpen = true,
}) {
  const [open, setOpen] = useState(defaultOpen);
  const reduceMotion = useReducedMotion();

  const totalUsed = items.reduce((sum, item) => sum + Math.max(0, Number(item.value) || 0), 0);
  const safeLimit = Math.max(0, Number(limit) || 0);
  const isOver = safeLimit > 0 ? totalUsed > safeLimit : totalUsed > 0;
  const available = Math.max(0, safeLimit - totalUsed);
  const pct = safeLimit > 0 ? Math.min(100, Math.round((totalUsed / safeLimit) * 100)) : 0;
  const rawPct = safeLimit > 0 ? Math.round((totalUsed / safeLimit) * 100) : 0;

  const fmt = (val) => {
    if (typeof formatValue === "function") return formatValue(val);
    return `${Number(val).toLocaleString()} ${unit}`;
  };

  return (
    <div className={`ec-context-meter ${isOver ? "ec-context-meter--over" : ""}`}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 text-left focus-visible:outline-none"
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-display text-sm font-semibold text-[#141A45] dark:text-[#EAF0FF]">
              {title}
            </span>
            {isOver && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#D6423A] dark:text-[#F06C65]">
                <AlertTriangle className="h-3.5 w-3.5" />
                Over limit ({rawPct}%)
              </span>
            )}
          </div>
          <div className="mt-0.5 text-xs tabular-nums text-[#5D6485] dark:text-[#98A3C7]">
            {fmt(totalUsed)} of {fmt(safeLimit)} ({rawPct}%)
          </div>
        </div>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#5D6485] transition-transform duration-200 dark:text-[#98A3C7] ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {/* Segmented fill bar */}
      <div
        className="ec-context-meter__bar mt-3.5"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={title}
      >
        {items.map((item) => {
          const val = Math.max(0, Number(item.value) || 0);
          const denom = Math.max(safeLimit, totalUsed, 1);
          const widthPct = (val / denom) * 100;
          if (widthPct <= 0) return null;
          return (
            <div
              key={item.label}
              className="ec-context-meter__seg"
              style={{
                width: `${widthPct}%`,
                backgroundColor: isOver ? "#D6423A" : item.color,
              }}
              title={`${item.label}: ${fmt(val)}`}
            />
          );
        })}
      </div>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="breakdown"
            initial={reduceMotion ? false : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={reduceMotion ? undefined : { opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="ec-context-meter__details"
          >
            <ul className="mt-3.5 divide-y divide-[#E8DFCB]/70 text-xs dark:divide-[#232C4D]">
              {items.map((item) => (
                <li key={item.label} className="flex items-center justify-between gap-3 py-2">
                  <span className="flex items-center gap-2 font-medium text-[#141A45] dark:text-[#EAF0FF]">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-sm"
                      style={{ backgroundColor: item.color }}
                      aria-hidden="true"
                    />
                    {item.label}
                  </span>
                  <span className="font-mono tabular-nums text-[#5D6485] dark:text-[#98A3C7]">
                    {fmt(item.value)}
                  </span>
                </li>
              ))}
              <li className="flex items-center justify-between gap-3 pt-2.5 pb-0.5 font-semibold">
                <span
                  className={
                    isOver
                      ? "text-[#D6423A] dark:text-[#F06C65]"
                      : "text-[#0B8F78] dark:text-[#2DD4B5]"
                  }
                >
                  {isOver ? "Exceeded by" : availableLabel}
                </span>
                <span
                  className={`font-mono tabular-nums ${
                    isOver
                      ? "text-[#D6423A] dark:text-[#F06C65]"
                      : "text-[#0B8F78] dark:text-[#2DD4B5]"
                  }`}
                >
                  {fmt(isOver ? totalUsed - safeLimit : available)}
                </span>
              </li>
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
