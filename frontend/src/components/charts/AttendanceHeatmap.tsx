import { useTheme } from "../../context/ThemeContext";
import { getHeatmapTone, THEME_TOKENS } from "../../theme/colors";
import type { EventDashboardRow } from "../../types/api";

export function AttendanceHeatmap({ events }: { events: EventDashboardRow[] }) {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  return (
    <div className={`p-6 ${THEME_TOKENS.surfaceCard}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">Check-ins by event</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Check-in conversion across your club&apos;s events
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
          <span>Low</span>
          <span className="h-3 w-3 rounded bg-[#fecdd3] dark:bg-rose-500/40" />
          <span className="h-3 w-3 rounded bg-[#f59e0b]" />
          <span className="h-3 w-3 rounded bg-[#0284c7]" />
          <span className="h-3 w-3 rounded bg-[#059669]" />
          <span>High</span>
        </div>
      </div>

      {events.length === 0 ? (
        <p className="mt-5 text-sm text-slate-500 dark:text-slate-400">
          No events yet. Check-in rates will appear once events have reservations.
        </p>
      ) : (
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {events.map((event) => {
            const hasData = event.reservations > 0;
            const rate = hasData ? Math.round((event.checkins / event.reservations) * 100) : 0;
            const tone = getHeatmapTone(rate, hasData, isDark);

            return (
              <div
                key={event.event_id}
                title={`${event.title}: ${event.checkins}/${event.reservations} checked in`}
                style={{ backgroundColor: tone.bg, color: tone.text, borderColor: tone.border }}
                className="rounded-2xl border p-4 transition duration-200 hover:-translate-y-0.5 hover:shadow-sm"
              >
                <div className="truncate text-[11px] font-bold uppercase tracking-wider opacity-90">
                  {event.title}
                </div>
                <div className="mt-1.5 text-2xl font-extrabold tabular-nums">
                  {hasData ? `${rate}%` : "—"}
                </div>
                <div className="mt-0.5 text-[11px] font-medium opacity-85">
                  {event.checkins}/{event.reservations} · {event.remaining_quota} seats left
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
