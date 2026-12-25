import { Link } from "react-router-dom";
import { Building2, MapPin, Trees } from "lucide-react";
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
  OTHER: "Campus Event",
};

interface EventTicketRowProps {
  event: EventItem;
  /** Surface background color behind the row so the ticket punch-outs match seamlessly. */
  notchSurface?: "card" | "canvas";
  className?: string;
}

export function EventTicketRow({
  event,
  notchSurface = "card",
  className = "",
}: EventTicketRowProps) {
  const clubColor = getClubColor(event.club.name, event.club.color);
  const clubPhoto = getClubContent(event.club.slug)?.gallery?.[0]?.src;
  const startDate = new Date(event.starts_at);
  const monthShort = startDate.toLocaleDateString(undefined, { month: "short" }).toUpperCase();
  const dayNum = startDate.getDate();
  const yearNum = startDate.getFullYear();
  const timeStr = startDate.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });

  const totalQuota = event.total_quota || 0;
  const remaining = event.total_remaining || 0;
  const remainingPct = totalQuota > 0 ? (remaining / totalQuota) * 100 : 100;
  const isFull = remaining <= 0 && totalQuota > 0;
  const isLow = !isFull && remainingPct < 20;

  const notchClass =
    notchSurface === "canvas" ? "bg-[#FBF6EC] dark:bg-[#0B1020]" : "bg-white dark:bg-[#131A33]";

  const seatTone = isFull
    ? "text-[#D6423A] dark:text-[#F06C65]"
    : isLow
      ? "text-[#B46E05] dark:text-[#F0A935]"
      : "text-[#0A9B7E] dark:text-[#2DD4B5]";

  const passCode = `EC-${String(event.id).padStart(4, "0")}`;

  return (
    <article
      className={`group flex flex-col gap-3 py-4 sm:grid sm:grid-cols-[88px_1fr_236px] sm:items-center sm:gap-7 sm:py-7 lg:grid-cols-[96px_1fr_268px] ${className}`}
    >
      {/* Left date & time column (inline compact badge on mobile, stacked column on desktop) */}
      <div className="flex items-center justify-between gap-2 sm:flex-col sm:justify-center sm:gap-1 sm:text-center">
        <div className="flex items-baseline gap-1.5 sm:flex-col sm:items-center sm:gap-0">
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#535D7C] dark:text-[#98A3C7]">
            {monthShort}
          </span>
          <span className="font-display text-xl font-bold leading-none tabular-nums text-[#0F1B44] sm:my-0.5 sm:text-[34px] dark:text-[#EAF0FF]">
            {dayNum}
          </span>
          <span className="text-[11px] font-medium tabular-nums text-[#535D7C] dark:text-[#98A3C7]">
            {yearNum}
          </span>
        </div>
        <span className="rounded-[4px] bg-[#0F1B44] px-2 py-0.5 text-[10px] font-bold tracking-wider tabular-nums text-white sm:mt-2 sm:px-2.5 sm:py-1 dark:bg-[#232C4D] dark:text-[#EAF0FF]">
          {timeStr}
        </span>
      </div>

      {/* Middle editorial event copy & actions */}
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] sm:text-[11px]">
          <span className="text-[#535D7C] dark:text-[#98A3C7]">
            {event.club.name} · {TYPE_LABEL[event.event_type] || "Campus Event"}
          </span>
          <span className="text-[#E8DFCB] dark:text-[#232C4D]" aria-hidden="true">
            •
          </span>
          <span className={`tabular-nums ${seatTone}`}>
            {isFull ? "Full" : `${remaining} seats left`}
          </span>
        </div>

        <Link to={`/events/${event.id}`} className="block">
          <h3 className="font-display mt-1 text-lg font-bold leading-snug tracking-[-0.01em] text-[#0F1B44] transition-colors group-hover:text-[#0A9B7E] sm:mt-1.5 sm:text-[23px] dark:text-[#EAF0FF] dark:group-hover:text-[#2DD4B5]">
            {event.title}
          </h3>
        </Link>

        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#535D7C] sm:mt-2 sm:text-[13px] dark:text-[#98A3C7]">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0A9B7E] dark:text-[#2DD4B5]" />
            <span className="truncate">{event.venue}</span>
          </span>
          <span className="hidden items-center gap-1 text-xs sm:inline-flex">
            {event.is_outdoor ? (
              <>
                <Trees className="h-3.5 w-3.5 text-[#0A9B7E] dark:text-[#2DD4B5]" />
                <span>Outdoor</span>
              </>
            ) : (
              <>
                <Building2 className="h-3.5 w-3.5" />
                <span>Indoor</span>
              </>
            )}
          </span>
          <span className="hidden text-xs sm:inline">
            {event.open_to_external === false ? "ESTIN only" : "Open to external students"}
          </span>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-4 sm:mt-4 sm:gap-5">
          <Link
            to={`/events/${event.id}`}
            className="inline-flex items-center justify-center rounded-lg bg-[#14205B] px-4 py-2 text-xs font-semibold text-white shadow-[0_6px_16px_rgba(20,32,91,0.16)] transition hover:-translate-y-0.5 hover:bg-[#0F1948] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A9B7E] focus-visible:ring-offset-2 sm:px-5 sm:py-2.5 dark:bg-[#8FA2FF] dark:text-[#0B1020] dark:shadow-none dark:hover:bg-[#A6B6FF]"
          >
            {isFull ? "Check Availability" : "Get Free Pass"}
          </Link>
          <Link
            to={`/events/${event.id}`}
            className="text-xs font-semibold text-[#0F1B44] underline decoration-[#0F1B44]/35 underline-offset-4 transition hover:text-[#0A9B7E] hover:decoration-[#0A9B7E] dark:text-[#EAF0FF] dark:decoration-[#EAF0FF]/35 dark:hover:text-[#2DD4B5]"
          >
            View Details
          </Link>
        </div>
      </div>

      {/* Right perforated ticket-stub visual (slim bar on mobile, full stub on tablet/desktop) */}
      <Link
        to={`/events/${event.id}`}
        aria-label={`View ${event.title} pass details`}
        className="relative block h-[62px] w-full shrink-0 overflow-hidden rounded-[6px] shadow-[0_6px_18px_rgba(15,27,68,0.1)] transition duration-300 group-hover:shadow-[0_14px_30px_rgba(15,27,68,0.18)] sm:h-[120px] sm:shadow-[0_10px_24px_rgba(15,27,68,0.12)] lg:h-[130px] dark:shadow-[0_12px_28px_rgba(0,0,0,0.4)]"
        style={{
          background: `linear-gradient(135deg, #0F1B44 0%, #14205B 42%, ${clubColor} 100%)`,
        }}
      >
        {clubPhoto && (
          <>
            <img
              src={clubPhoto}
              alt=""
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover opacity-50"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#0F1B44]/85 via-[#14205B]/55 to-transparent"
            />
          </>
        )}

        {/* Subtle campus diagonal light sheen */}
        <svg
          viewBox="0 0 280 140"
          fill="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-20"
        >
          <circle cx="215" cy="18" r="76" stroke="white" strokeWidth="1.2" />
          <circle cx="215" cy="18" r="46" stroke="white" strokeWidth="1" strokeDasharray="4 4" />
          <line x1="0" y1="108" x2="280" y2="34" stroke="white" strokeWidth="0.75" />
        </svg>

        {/* Left serrated perforation dots */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-1.5 left-0 z-20 flex flex-col justify-between sm:inset-y-2"
        >
          {Array.from({ length: 5 }).map((_, idx) => (
            <span key={idx} className={`-ml-[4px] h-2 w-2 rounded-full ${notchClass}`} />
          ))}
        </div>

        {/* Inner vertical dashed tear line */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-1.5 left-3.5 border-l border-dashed border-white/30 sm:inset-y-2 sm:left-4"
        />

        {/* Right semicircular thumb notch */}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute -right-[16px] top-1/2 z-20 h-8 w-8 -translate-y-1/2 rounded-full sm:-right-[22px] sm:h-11 sm:w-11 ${notchClass}`}
        />

        {/* Ticket stub inner graphic */}
        <div className="relative z-10 flex h-full flex-row items-center justify-between py-2 pl-6 pr-7 text-white transition-transform duration-300 group-hover:scale-[1.02] sm:flex-col sm:items-stretch sm:justify-between sm:py-3.5 sm:pl-7 sm:pr-8">
          <div className="hidden items-center justify-between gap-2 sm:flex">
            <span className="font-mono text-[10px] font-semibold tracking-[0.12em] text-white/75">
              {passCode}
            </span>
            <span className="rounded bg-white/18 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white backdrop-blur-xs">
              Free
            </span>
          </div>

          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/35 bg-white p-0.5 shadow-md sm:h-12 sm:w-12 sm:rounded-xl sm:p-1">
              <ClubLogo
                name={event.club.name}
                fallbackColor={clubColor}
                sizeClass="h-8 w-8 rounded-md sm:h-10 sm:w-10 sm:rounded-lg"
              />
            </div>
            <div className="min-w-0">
              <p className="truncate font-display text-xs font-bold leading-tight text-white sm:text-sm">
                {event.club.name}
              </p>
              <p className="mt-0.5 truncate text-[10px] text-white/75 sm:text-[11px]">
                {event.total_reserved}/{totalQuota} reserved
              </p>
            </div>
          </div>

          <span className="shrink-0 rounded bg-white/18 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-white sm:hidden">
            {passCode}
          </span>

          <div className="hidden h-1 w-full overflow-hidden rounded-full bg-white/20 sm:block">
            <div
              className="h-full rounded-full bg-white/90 transition-all duration-300"
              style={{
                width: `${totalQuota > 0 ? Math.min(100, Math.round((event.total_reserved / totalQuota) * 100)) : 0}%`,
              }}
            />
          </div>
        </div>
      </Link>
    </article>
  );
}
