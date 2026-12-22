import { Link } from "react-router-dom";
import { ArrowRight, Building2, MapPin, Trees } from "lucide-react";
import { getClubColor, THEME_TOKENS } from "../theme/colors";
import type { EventItem } from "../types/api";
import { ClubLogo } from "./ClubBadge";
import { EventTypeBadge } from "./StatusBadge";

export function EventCard({ event }: { event: EventItem }) {
  const startDate = new Date(event.starts_at);
  const monthShort = startDate.toLocaleDateString(undefined, { month: "short" }).toUpperCase();
  const dayNum = startDate.getDate();
  const formattedTime = startDate.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  const clubColor = getClubColor(event.club.name, event.club.color);
  const totalQuota = event.total_quota;
  const remaining = event.total_remaining;
  const remainingPct = totalQuota > 0 ? (remaining / totalQuota) * 100 : 0;
  const reservedPct =
    totalQuota > 0 ? Math.min(100, ((totalQuota - remaining) / totalQuota) * 100) : 0;

  // Seats progress bar turns amber under 20% left and red when full
  const barColor =
    remaining <= 0
      ? "bg-rose-600"
      : remainingPct < 20
        ? "bg-amber-500"
        : "bg-[#1D4ED8] dark:bg-blue-500";

  const seatsTextColor =
    remaining <= 0
      ? "text-rose-600 dark:text-rose-400"
      : remainingPct < 20
        ? "text-amber-600 dark:text-amber-400"
        : "text-slate-600 dark:text-slate-300";

  return (
    <Link
      to={`/events/${event.id}`}
      className={`group flex flex-col justify-between overflow-hidden ${THEME_TOKENS.surfaceInteractive}`}
    >
      <div>
        <div className="h-1.5 w-full" style={{ backgroundColor: clubColor }} />

        <div className="p-5">
          {/* Top row: Club logo + type badge + indoor/outdoor icon */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200">
              <ClubLogo
                name={event.club.name}
                fallbackColor={clubColor}
                sizeClass="h-6 w-6 rounded-lg"
              />
              {event.club.name}
            </span>
            <div className="flex items-center gap-1.5">
              <span
                title={event.is_outdoor ? "Outdoor event" : "Indoor event"}
                className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300"
              >
                {event.is_outdoor ? (
                  <>
                    <Trees className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                    Outdoor
                  </>
                ) : (
                  <>
                    <Building2 className="h-3 w-3 text-slate-500" />
                    Indoor
                  </>
                )}
              </span>
              <EventTypeBadge type={event.event_type} />
            </div>
          </div>

          {/* Middle row: Calendar tile on the left + Title & venue */}
          <div className="mt-4 flex items-start gap-3.5">
            <div className="flex w-12 shrink-0 flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50 py-1.5 text-center dark:border-slate-700 dark:bg-[#0D162B]">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#1D4ED8] dark:text-blue-400">
                {monthShort}
              </span>
              <span className="font-display text-lg font-bold leading-tight text-slate-900 dark:text-white">
                {dayNum}
              </span>
            </div>

            <div className="min-w-0 flex-1">
              <h3 className="font-display text-base font-bold leading-snug text-slate-900 transition group-hover:text-[#1D4ED8] dark:text-white dark:group-hover:text-blue-400">
                {event.title}
              </h3>
              <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">
                  {formattedTime} · {event.venue}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom: Seats progress bar + stub CTA */}
      <div className="border-t border-dashed border-slate-200 px-5 py-3.5 dark:border-slate-700">
        <div className="flex items-center justify-between text-xs">
          <span className={`font-semibold tabular-nums ${seatsTextColor}`}>
            {remaining} / {totalQuota} seats left
          </span>
          <span className="inline-flex items-center gap-1 font-semibold text-[#1D4ED8] transition group-hover:translate-x-0.5 dark:text-blue-400">
            Reserve
            <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </div>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className={`h-full rounded-full transition-all duration-500 ${barColor}`}
            style={{ width: `${reservedPct}%` }}
          />
        </div>
      </div>
    </Link>
  );
}
