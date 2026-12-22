import { CalendarCheck2, CalendarDays, Ticket, Users } from "lucide-react";
import type { DashboardTotals } from "../../types/api";

export function KpiCards({ totals }: { totals: DashboardTotals }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <div className="kpi-rose flex items-center gap-4 rounded-3xl p-5 shadow-card">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-rose-600 shadow-sm dark:bg-slate-900/80 dark:text-rose-300">
          <CalendarDays className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">Events</div>
          <div className="mt-1 text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white">
            {totals.events}
            <span className="ml-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
              {totals.events === 1 ? "event" : "events"}
            </span>
          </div>
        </div>
      </div>

      <div className="kpi-lavender flex items-center gap-4 rounded-3xl p-5 shadow-card">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-indigo-600 shadow-sm dark:bg-slate-900/80 dark:text-indigo-300">
          <Users className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Participants
          </div>
          <div className="mt-1 text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white">
            {totals.participants}
          </div>
        </div>
      </div>

      <div className="kpi-sky flex items-center gap-4 rounded-3xl p-5 shadow-card">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-sky-600 shadow-sm dark:bg-slate-900/80 dark:text-sky-300">
          <Ticket className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Reservations
          </div>
          <div className="mt-1 text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white">
            {totals.reservations}
          </div>
        </div>
      </div>

      <div className="kpi-mint flex items-center gap-4 rounded-3xl p-5 shadow-card">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-emerald-600 shadow-sm dark:bg-slate-900/80 dark:text-emerald-300">
          <CalendarCheck2 className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">Check-ins</div>
          <div className="mt-1 text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white">
            {totals.checkins}
          </div>
        </div>
      </div>
    </div>
  );
}
