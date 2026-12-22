import { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { CalendarCheck2, CalendarDays, Ticket, Users, Wallet } from "lucide-react";
import { formatDzd, parseDzdToInt, THEME_TOKENS } from "../../theme/colors";
import type { DashboardTotals } from "../../types/api";

function AnimatedInt({ value }: { value: number }) {
  const reduceMotion = useReducedMotion();
  const [display, setDisplay] = useState(reduceMotion ? value : 0);

  useEffect(() => {
    if (reduceMotion) {
      setDisplay(value);
      return;
    }
    const start = performance.now();
    const dur = 650;
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(value * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, reduceMotion]);

  return <>{display.toLocaleString()}</>;
}

export function KpiCards({
  totals,
  mode = "activity",
}: {
  totals: DashboardTotals;
  mode?: "activity" | "finance";
}) {
  if (mode === "finance") {
    const spentDzd = totals.total_spent_dzd ?? "0";
    const avgCostDzd = totals.avg_cost_per_attendee_dzd ?? "0";
    const totalBudgetInt = parseDzdToInt(totals.total_budget_dzd ?? "0");
    const totalSpentInt = parseDzdToInt(spentDzd);
    const overBudget = totalBudgetInt > 0n && totalSpentInt > totalBudgetInt;

    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className={`overflow-hidden ${THEME_TOKENS.surfaceCard}`}>
          <div className="h-1.5 w-full bg-[#14205B] dark:bg-[#8FA2FF]" />
          <div className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#535D7C] dark:text-[#98A3C7]">
                Total spent
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#E8DFCB] bg-white text-[#14205B] shadow-sm dark:border-[#232C4D] dark:bg-[#0B1020] dark:text-[#8FA2FF]">
                <Wallet className="h-4 w-4" />
              </span>
            </div>
            <div
              className={`mt-3 font-display text-2xl font-bold tabular-nums ${
                overBudget ? "text-[#D6423A]" : "text-[#0F1B44] dark:text-[#EAF0FF]"
              }`}
            >
              {formatDzd(spentDzd)}
            </div>
            <div className="mt-1 text-xs text-[#535D7C] dark:text-[#98A3C7]">
              of {formatDzd(totals.total_budget_dzd ?? "0")} budgeted
            </div>
          </div>
        </div>

        <div className={`overflow-hidden ${THEME_TOKENS.surfaceCard}`}>
          <div className="h-1.5 w-full bg-[#0A9B7E] dark:bg-[#2DD4B5]" />
          <div className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#535D7C] dark:text-[#98A3C7]">
                Events held
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#E8DFCB] bg-white text-[#0A9B7E] shadow-sm dark:border-[#232C4D] dark:bg-[#0B1020] dark:text-[#2DD4B5]">
                <CalendarDays className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-3 font-display text-2xl font-bold tabular-nums text-[#0A9B7E] dark:text-[#2DD4B5]">
              <AnimatedInt value={totals.events} />
            </div>
            <div className="mt-1 text-xs text-[#535D7C] dark:text-[#98A3C7]">
              Across active campus schedule
            </div>
          </div>
        </div>

        <div className={`overflow-hidden ${THEME_TOKENS.surfaceCard}`}>
          <div className="h-1.5 w-full bg-[#2BA5C9]" />
          <div className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#535D7C] dark:text-[#98A3C7]">
                Total attendees
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#E8DFCB] bg-white text-[#2BA5C9] shadow-sm dark:border-[#232C4D] dark:bg-[#0B1020]">
                <Users className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-3 font-display text-2xl font-bold tabular-nums text-[#0F1B44] dark:text-[#EAF0FF]">
              <AnimatedInt value={totals.reservations} />
            </div>
            <div className="mt-1 text-xs text-[#535D7C] dark:text-[#98A3C7]">
              {totals.checkins} checked in at the door
            </div>
          </div>
        </div>

        <div className={`overflow-hidden ${THEME_TOKENS.surfaceCard}`}>
          <div className="h-1.5 w-full bg-[#D9A21B]" />
          <div className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#535D7C] dark:text-[#98A3C7]">
                Avg cost / attendee
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#E8DFCB] bg-white text-[#B46E05] shadow-sm dark:border-[#232C4D] dark:bg-[#0B1020] dark:text-[#F5B041]">
                <Ticket className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-3 font-display text-2xl font-bold tabular-nums text-[#0F1B44] dark:text-[#EAF0FF]">
              {formatDzd(avgCostDzd)}
            </div>
            <div className="mt-1 text-xs text-[#535D7C] dark:text-[#98A3C7]">
              Computed in integer DZD
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <div className={`overflow-hidden ${THEME_TOKENS.surfaceCard}`}>
        <div className="h-1.5 w-full bg-[#14205B] dark:bg-[#8FA2FF]" />
        <div className="flex items-center gap-4 p-5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#E8DFCB] bg-white text-[#14205B] shadow-sm dark:border-[#232C4D] dark:bg-[#0B1020] dark:text-[#8FA2FF]">
            <CalendarDays className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-[#535D7C] dark:text-[#98A3C7]">Events</div>
            <div className="mt-0.5 font-display text-2xl font-bold tabular-nums text-[#0F1B44] dark:text-[#EAF0FF]">
              <AnimatedInt value={totals.events} />
            </div>
          </div>
        </div>
      </div>

      <div className={`overflow-hidden ${THEME_TOKENS.surfaceCard}`}>
        <div className="h-1.5 w-full bg-[#2BA5C9]" />
        <div className="flex items-center gap-4 p-5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#E8DFCB] bg-white text-[#2BA5C9] shadow-sm dark:border-[#232C4D] dark:bg-[#0B1020]">
            <Users className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-[#535D7C] dark:text-[#98A3C7]">
              Participants
            </div>
            <div className="mt-0.5 font-display text-2xl font-bold tabular-nums text-[#0F1B44] dark:text-[#EAF0FF]">
              <AnimatedInt value={totals.participants} />
            </div>
          </div>
        </div>
      </div>

      <div className={`overflow-hidden ${THEME_TOKENS.surfaceCard}`}>
        <div className="h-1.5 w-full bg-[#D9A21B]" />
        <div className="flex items-center gap-4 p-5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#E8DFCB] bg-white text-[#B46E05] shadow-sm dark:border-[#232C4D] dark:bg-[#0B1020] dark:text-[#F5B041]">
            <Ticket className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-[#535D7C] dark:text-[#98A3C7]">
              Reservations
            </div>
            <div className="mt-0.5 font-display text-2xl font-bold tabular-nums text-[#0F1B44] dark:text-[#EAF0FF]">
              <AnimatedInt value={totals.reservations} />
            </div>
          </div>
        </div>
      </div>

      <div className={`overflow-hidden ${THEME_TOKENS.surfaceCard}`}>
        <div className="h-1.5 w-full bg-[#0A9B7E] dark:bg-[#2DD4B5]" />
        <div className="flex items-center gap-4 p-5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#E8DFCB] bg-white text-[#0A9B7E] shadow-sm dark:border-[#232C4D] dark:bg-[#0B1020] dark:text-[#2DD4B5]">
            <CalendarCheck2 className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-[#535D7C] dark:text-[#98A3C7]">
              Check-ins
            </div>
            <div className="mt-0.5 font-display text-2xl font-bold tabular-nums text-[#0A9B7E] dark:text-[#2DD4B5]">
              <AnimatedInt value={totals.checkins} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
