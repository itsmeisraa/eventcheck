import { useTheme } from "../../context/ThemeContext";
import { getHeatmapTone, THEME_TOKENS } from "../../theme/colors";
import type { AttendanceHeatmapCell, EventDashboardRow } from "../../types/api";

export function AttendanceHeatmap({
  events,
  cells,
}: {
  events?: EventDashboardRow[];
  cells?: AttendanceHeatmapCell[];
}) {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  if (cells && cells.length > 0) {
    return (
      <div className={`p-5 sm:p-6 ${THEME_TOKENS.surfaceCard}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold text-[#141A45] dark:text-[#EAF0FF]">
              Attendance Heatmap by Event Type
            </h3>
            <p className="text-xs text-[#5D6485] dark:text-[#98A3C7]">
              Check-in conversion rate across event formats
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-[10px] font-semibold text-[#5D6485] dark:text-[#98A3C7]">
            <span>Low</span>
            <span className="h-3 w-3 rounded bg-[#FDECEC] dark:bg-[#3A1E22]" />
            <span className="h-3 w-3 rounded bg-[#FDF3E3] dark:bg-[#3B2B14]" />
            <span className="h-3 w-3 rounded bg-[#E3F5F1] dark:bg-[#123834]" />
            <span className="h-3 w-3 rounded bg-[#14B8A0] dark:bg-[#2DD4B5]" />
            <span>High</span>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {cells.map((cell) => {
            const hasData = cell.reservations > 0;
            const tone = getHeatmapTone(cell.rate_pct, hasData, isDark);
            return (
              <div
                key={`${cell.club_name}-${cell.event_type}`}
                style={{ backgroundColor: tone.bg, color: tone.text, borderColor: tone.border }}
                className="rounded-lg border p-3.5 transition duration-200 hover:-translate-y-0.5"
              >
                <div className="truncate text-[10px] font-bold uppercase tracking-wider opacity-85">
                  {cell.event_type} · {cell.club_name}
                </div>
                <div className="mt-1.5 font-display text-2xl font-bold tabular-nums">
                  {hasData ? `${cell.rate_pct}%` : "—"}
                </div>
                <div className="mt-0.5 text-[11px] font-medium opacity-85">
                  {cell.checkins}/{cell.reservations} checked in
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  const list = events || [];

  return (
    <div className={`p-5 sm:p-6 ${THEME_TOKENS.surfaceCard}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-base font-bold text-[#141A45] dark:text-[#EAF0FF]">
            Attendance by Event
          </h3>
          <p className="text-xs text-[#5D6485] dark:text-[#98A3C7]">
            Check-in conversion rate across events
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-[10px] font-semibold text-[#5D6485] dark:text-[#98A3C7]">
          <span>Low</span>
          <span className="h-3 w-3 rounded bg-[#FDECEC] dark:bg-[#3A1E22]" />
          <span className="h-3 w-3 rounded bg-[#FDF3E3] dark:bg-[#3B2B14]" />
          <span className="h-3 w-3 rounded bg-[#E3F5F1] dark:bg-[#123834]" />
          <span className="h-3 w-3 rounded bg-[#14B8A0] dark:bg-[#2DD4B5]" />
          <span>High</span>
        </div>
      </div>

      {list.length === 0 ? (
        <p className="mt-4 text-sm text-[#5D6485] dark:text-[#98A3C7]">
          No events yet. Check-in rates will appear once events have reservations.
        </p>
      ) : (
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {list.map((event) => {
            const hasData = event.reservations > 0;
            const rate = hasData ? Math.round((event.checkins / event.reservations) * 100) : 0;
            const tone = getHeatmapTone(rate, hasData, isDark);

            return (
              <div
                key={event.event_id}
                style={{ backgroundColor: tone.bg, color: tone.text, borderColor: tone.border }}
                className="rounded-lg border p-3.5 transition duration-200 hover:-translate-y-0.5"
              >
                <div className="truncate text-[10px] font-bold uppercase tracking-wider opacity-85">
                  {event.title}
                </div>
                <div className="mt-1.5 font-display text-2xl font-bold tabular-nums">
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
