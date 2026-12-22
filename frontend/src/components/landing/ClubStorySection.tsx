import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, CalendarDays, MapPin, Ticket } from "lucide-react";
import { getClubContent } from "../../content/clubs";
import { getClubColor, THEME_TOKENS } from "../../theme/colors";
import type { Club, EventItem } from "../../types/api";
import { ClubLogo } from "../ClubBadge";
import { EventTypeBadge, SeatsBadge } from "../StatusBadge";
import { AnimatedCounter } from "./AnimatedCounter";

interface ClubStorySectionProps {
  club: Club;
  events: EventItem[];
  index: number;
}

export function ClubStorySection({ club, events, index }: ClubStorySectionProps) {
  const reduceMotion = useReducedMotion();
  const color = getClubColor(club.name, club.color);
  const content = getClubContent(club.slug);

  const totalAttendees = events.reduce((acc, ev) => acc + ev.total_reserved, 0);
  const famousEvents = [...events].sort((a, b) => b.total_reserved - a.total_reserved).slice(0, 4);
  const upcomingEvents = events.slice(0, 3);

  return (
    <section
      id={`club-${club.slug}`}
      className="relative scroll-mt-16 border-t border-slate-200/80 py-16 sm:py-20 dark:border-slate-800"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <motion.div
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 18 }}
          whileInView={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.4 }}
          className="grid gap-8 lg:grid-cols-12 lg:items-start"
        >
          {/* Left: Club Identity + Counters */}
          <div className="space-y-5 lg:col-span-5">
            <span
              className="inline-block rounded-full px-3 py-1 text-xs font-bold text-white"
              style={{ backgroundColor: color }}
            >
              0{index + 1} · {club.name}
            </span>

            <div className="flex items-center gap-4">
              <ClubLogo name={club.name} fallbackColor={color} sizeClass="h-14 w-14 rounded-2xl" />
              <div>
                <h2 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
                  {club.name}
                </h2>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {content?.tagline || club.description}
                </p>
              </div>
            </div>

            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {club.description || content?.about}
            </p>

            <div className="grid grid-cols-2 gap-3">
              <AnimatedCounter value={events.length} label="Events held" accentColor={color} />
              <AnimatedCounter value={totalAttendees} label="Seats reserved" accentColor={color} />
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                to={`/clubs/${club.slug}`}
                className={`px-4 py-2 text-xs ${THEME_TOKENS.secondaryButton}`}
              >
                Club profile
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to={`/events?club=${club.id}`}
                className="inline-flex items-center gap-1.5 px-2 py-2 text-xs font-semibold text-[#1D4ED8] hover:underline dark:text-blue-400"
              >
                All {club.name} events
              </Link>
            </div>
          </div>

          {/* Right: Famous Events Carousel + Upcoming Reserve Cards */}
          <div className="space-y-6 lg:col-span-7">
            {famousEvents.length > 0 && (
              <div>
                <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Famous Events
                </h3>
                <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2">
                  {famousEvents.map((ev) => (
                    <Link
                      key={ev.id}
                      to={`/events/${ev.id}`}
                      className={`group min-w-[230px] max-w-[250px] shrink-0 snap-start overflow-hidden ${THEME_TOKENS.surfaceInteractive}`}
                    >
                      <div className="h-1.5 w-full" style={{ backgroundColor: color }} />
                      <div className="p-4">
                        <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          <span>{new Date(ev.starts_at).toLocaleDateString()}</span>
                          <span>{ev.total_reserved} attendees</span>
                        </div>
                        <div className="font-display mt-2 truncate text-sm font-bold text-slate-900 group-hover:text-[#1D4ED8] dark:text-white dark:group-hover:text-blue-400">
                          {ev.title}
                        </div>
                        <div className="mt-1 flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                          <MapPin className="h-3 w-3 shrink-0" />
                          <span className="truncate">{ev.venue}</span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {upcomingEvents.length > 0 && (
              <div className="space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Next Upcoming
                </h3>
                {upcomingEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className={`flex flex-wrap items-center justify-between gap-3 p-4 ${THEME_TOKENS.surfaceCard}`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display truncate text-sm font-bold text-slate-900 dark:text-white">
                          {ev.title}
                        </span>
                        <EventTypeBadge type={ev.event_type} />
                        <SeatsBadge remaining={ev.total_remaining} />
                      </div>
                      <div className="mt-1 flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <CalendarDays className="h-3.5 w-3.5" />
                          {new Date(ev.starts_at).toLocaleDateString()}
                        </span>
                        <span className="truncate">{ev.venue}</span>
                      </div>
                    </div>

                    <Link
                      to={`/events/${ev.id}`}
                      className={`px-4 py-2 text-xs ${THEME_TOKENS.primaryButton}`}
                    >
                      <Ticket className="h-3.5 w-3.5" />
                      Reserve
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
