import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Building2, CalendarDays, MapPin, Trees } from "lucide-react";
import { getClubContent } from "../content/clubs";
import { getClubColor } from "../theme/colors";
import type { EventItem } from "../types/api";
import { ClubLogo } from "./ClubBadge";

const TYPE_LABEL: Record<string, string> = {
  HACKATHON: "Hackathon",
  CTF: "CTF",
  DATATHON: "Datathon",
  TRIP: "Trip",
  HIKE: "Hike",
  OTHER: "Event",
};

/**
 * EventCard reusing the EventCheck ticket-stub visual motif:
 * - Club-colored top bar with club logo
 * - Seats progress bar (amber under 20% remaining, error red when full)
 * - Clean unboxed metadata (type, indoor/outdoor icon, venue, date)
 */
export function EventCard({ event }: { event: EventItem }) {
  const reduceMotion = useReducedMotion();
  const clubColor = getClubColor(event.club.name, event.club.color);
  const clubPhoto = getClubContent(event.club.slug)?.gallery?.[0]?.src;
  const totalQuota = event.total_quota || 0;
  const remaining = event.total_remaining || 0;
  const usedPct =
    totalQuota > 0 ? Math.min(100, Math.round((event.total_reserved / totalQuota) * 100)) : 0;
  const remainingPct = totalQuota > 0 ? (remaining / totalQuota) * 100 : 100;

  const isFull = remaining <= 0 && totalQuota > 0;
  const isLow = !isFull && remainingPct < 20;
  const barColor = isFull ? "#D6423A" : isLow ? "#D98A0B" : "#14B8A0";

  return (
    <motion.div
      layoutId={`event-card-${event.id}`}
      whileHover={reduceMotion ? undefined : { y: -3 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="h-full"
    >
      <Link
        to={`/events/${event.id}`}
        className="group flex h-full flex-col overflow-hidden rounded-[16px] border border-[#E8DFCB]/90 bg-white shadow-[0_8px_26px_rgba(15,27,68,0.05)] transition-all duration-200 hover:border-[#0A9B7E]/45 hover:shadow-[0_14px_34px_rgba(15,27,68,0.09)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A9B7E] dark:border-[#232C4D] dark:bg-[#131A33] dark:shadow-[0_12px_30px_rgba(0,0,0,0.28)] dark:hover:border-[#2DD4B5]/50"
      >
        {/* Club accent strip */}
        <div className="h-2 w-full" style={{ backgroundColor: clubColor }} />
        {clubPhoto && (
          <img
            src={clubPhoto}
            alt=""
            loading="lazy"
            className="h-32 w-full shrink-0 object-cover"
          />
        )}

        <div className="flex flex-1 flex-col p-5">
          {/* Header: framed club logo + club name + quiet metadata */}
          <div className="flex items-center justify-between gap-2 text-xs text-[#535D7C] dark:text-[#98A3C7]">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="rounded-lg border border-[#E8DFCB] bg-white p-0.5 shadow-sm dark:border-[#232C4D] dark:bg-[#0B1020]">
                <ClubLogo
                  name={event.club.name}
                  fallbackColor={clubColor}
                  sizeClass="h-6 w-6 rounded-md"
                />
              </div>
              <span className="truncate font-semibold text-[#0F1B44] dark:text-[#EAF0FF]">
                {event.club.name}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <span className="rounded-md border border-[#E8DFCB] bg-[#FBF6EC] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#0F1B44] dark:border-[#232C4D] dark:bg-[#0B1020] dark:text-[#EAF0FF]">
                {TYPE_LABEL[event.event_type] || "Event"}
              </span>
              {event.is_outdoor ? (
                <span className="inline-flex items-center gap-1" title="Outdoor event">
                  <Trees className="h-3.5 w-3.5 text-[#0A9B7E] dark:text-[#2DD4B5]" />
                </span>
              ) : (
                <span className="inline-flex items-center gap-1" title="Indoor event">
                  <Building2 className="h-3.5 w-3.5 text-[#535D7C] dark:text-[#98A3C7]" />
                </span>
              )}
            </div>
          </div>

          <h3 className="font-display mt-4 text-lg font-bold leading-snug text-[#0F1B44] transition-colors group-hover:text-[#0A9B7E] dark:text-[#EAF0FF] dark:group-hover:text-[#2DD4B5]">
            {event.title}
          </h3>

          <div className="mt-3 space-y-1.5 text-xs text-[#535D7C] dark:text-[#98A3C7]">
            <div className="flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5 shrink-0" />
              <span className="tabular-nums">
                {new Date(event.starts_at).toLocaleString([], {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{event.venue}</span>
            </div>
          </div>

          {/* Perforated divider matching Ticket motif */}
          <div className="relative my-4 border-t border-dashed border-[#E8DFCB] dark:border-[#232C4D]" />

          {/* Footer: seats bar + action */}
          <div className="mt-auto space-y-2.5">
            <div className="flex items-center justify-between text-xs tabular-nums">
              <span
                className={
                  isFull
                    ? "font-semibold text-[#D6423A] dark:text-[#F06C65]"
                    : isLow
                      ? "font-semibold text-[#B46E05] dark:text-[#F0A935]"
                      : "font-semibold text-[#0A9B7E] dark:text-[#2DD4B5]"
                }
              >
                {isFull ? "Full" : `${remaining} seats left`}
              </span>
              <span className="text-[#535D7C] dark:text-[#98A3C7]">
                {event.total_reserved}/{totalQuota} · Free
              </span>
            </div>

            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EFE6D3] dark:bg-[#232C4D]">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{ width: `${usedPct}%`, backgroundColor: barColor }}
              />
            </div>

            <div className="flex items-center justify-between pt-1.5 text-xs">
              <span className="text-[#535D7C] dark:text-[#98A3C7]">
                {event.open_to_external === false ? "ESTIN only" : "Open to external students"}
              </span>
              <span className="inline-flex items-center gap-1 rounded-xl bg-[#14205B] px-3 py-1.5 text-[11px] font-semibold text-white shadow-[0_6px_14px_rgba(20,32,91,0.14)] transition group-hover:bg-[#0F1948] dark:bg-[#8FA2FF] dark:text-[#0B1020] dark:shadow-none">
                Reserve
                <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
              </span>
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
