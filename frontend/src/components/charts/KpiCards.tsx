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
        <div className={`${THEME_TOKENS.surfaceCard} p-5`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#5D6485] dark:text-[#98A3C7]">
              Total spent
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1F2A7A]/10 text-[#1F2A7A] dark:bg-[#8FA2FF]/15 dark:text-[#8FA2FF]">
              <Wallet className="h-4 w-4" />
            </span>
          </div>
          <div
            className={`mt-2.5 font-display text-2xl font-bold tabular-nums ${
              overBudget ? "text-[#D6423A]" : "text-[#141A45] dark:text-[#EAF0FF]"
            }`}
          >
            {formatDzd(spentDzd)}
          </div>
          <div className="mt-1 text-xs text-[#5D6485] dark:text-[#98A3C7]">
            of {formatDzd(totals.total_budget_dzd ?? "0")} budgeted
          </div>
        </div>

        <div className={`${THEME_TOKENS.surfaceCard} p-5`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#5D6485] dark:text-[#98A3C7]">
              Events held
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#14B8A0]/12 text-[#0B8F78] dark:bg-[#2DD4B5]/15 dark:text-[#2DD4B5]">
              <CalendarDays className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2.5 font-display text-2xl font-bold tabular-nums text-[#141A45] dark:text-[#EAF0FF]">
            <AnimatedInt value={totals.events} />
          </div>
          <div className="mt-1 text-xs text-[#5D6485] dark:text-[#98A3C7]">
            Across active campus schedule
          </div>
        </div>

        <div className={`${THEME_TOKENS.surfaceCard} p-5`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#5D6485] dark:text-[#98A3C7]">
              Total attendees
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#4B6FD6]/12 text-[#4B6FD6] dark:bg-[#4B6FD6]/20 dark:text-[#8FA2FF]">
              <Users className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2.5 font-display text-2xl font-bold tabular-nums text-[#141A45] dark:text-[#EAF0FF]">
            <AnimatedInt value={totals.reservations} />
          </div>
          <div className="mt-1 text-xs text-[#5D6485] dark:text-[#98A3C7]">
            {totals.checkins} checked in at the door
          </div>
        </div>

        <div className={`${THEME_TOKENS.surfaceCard} p-5`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#5D6485] dark:text-[#98A3C7]">
              Avg cost / attendee
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#D9A21B]/12 text-[#B46E05] dark:bg-[#D9A21B]/20 dark:text-[#F5B041]">
              <Ticket className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2.5 font-display text-2xl font-bold tabular-nums text-[#141A45] dark:text-[#EAF0FF]">
            {formatDzd(avgCostDzd)}
          </div>
          <div className="mt-1 text-xs text-[#5D6485] dark:text-[#98A3C7]">
            Computed in integer DZD
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <div className={`${THEME_TOKENS.surfaceCard} flex items-center gap-4 p-5`}>
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#1F2A7A]/10 text-[#1F2A7A] dark:bg-[#8FA2FF]/15 dark:text-[#8FA2FF]">
          <CalendarDays className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-xs font-semibold text-[#5D6485] dark:text-[#98A3C7]">Events</div>
          <div className="mt-0.5 font-display text-2xl font-bold tabular-nums text-[#141A45] dark:text-[#EAF0FF]">
            <AnimatedInt value={totals.events} />
          </div>
        </div>
      </div>

      <div className={`${THEME_TOKENS.surfaceCard} flex items-center gap-4 p-5`}>
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#4B6FD6]/12 text-[#4B6FD6] dark:bg-[#4B6FD6]/20 dark:text-[#8FA2FF]">
          <Users className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-xs font-semibold text-[#5D6485] dark:text-[#98A3C7]">
            Participants
          </div>
          <div className="mt-0.5 font-display text-2xl font-bold tabular-nums text-[#141A45] dark:text-[#EAF0FF]">
            <AnimatedInt value={totals.participants} />
          </div>
        </div>
      </div>

      <div className={`${THEME_TOKENS.surfaceCard} flex items-center gap-4 p-5`}>
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#D9A21B]/12 text-[#B46E05] dark:bg-[#D9A21B]/20 dark:text-[#F5B041]">
          <Ticket className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-xs font-semibold text-[#5D6485] dark:text-[#98A3C7]">
            Reservations
          </div>
          <div className="mt-0.5 font-display text-2xl font-bold tabular-nums text-[#141A45] dark:text-[#EAF0FF]">
            <AnimatedInt value={totals.reservations} />
          </div>
        </div>
      </div>

      <div className={`${THEME_TOKENS.surfaceCard} flex items-center gap-4 p-5`}>
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#14B8A0]/12 text-[#0B8F78] dark:bg-[#2DD4B5]/15 dark:text-[#2DD4B5]">
          <CalendarCheck2 className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-xs font-semibold text-[#5D6485] dark:text-[#98A3C7]">Check-ins</div>
          <div className="mt-0.5 font-display text-2xl font-bold tabular-nums text-[#141A45] dark:text-[#EAF0FF]">
            <AnimatedInt value={totals.checkins} />
          </div>
        </div>
      </div>
    </div>
  );
}
