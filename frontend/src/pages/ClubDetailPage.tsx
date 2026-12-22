import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  ExternalLink,
  Mail,
  MapPin,
  Sparkles,
  Target,
  Ticket,
  Users,
} from "lucide-react";
import { ClubLogo } from "../components/ClubBadge";
import { ErrorBanner } from "../components/ErrorBanner";
import { AnimatedCounter } from "../components/landing/AnimatedCounter";
import { PageSkeleton } from "../components/LoadingSkeleton";
import { EventTypeBadge, SeatsBadge } from "../components/StatusBadge";
import { getClubContent } from "../content/clubs";
import { ApiError } from "../services/apiClient";
import { listClubs, listEvents } from "../services/eventsApi";
import { getClubColor, THEME_TOKENS } from "../theme/colors";
import type { Club, EventItem } from "../types/api";

function GalleryImage({
  src,
  caption,
  fallbackColor,
}: {
  src: string;
  caption: string;
  fallbackColor: string;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <div className={`overflow-hidden ${THEME_TOKENS.surfaceCard}`}>
      <div className="relative h-40 w-full bg-slate-100 dark:bg-[#0D162B]">
        {!failed ? (
          <img
            src={src}
            alt={caption}
            loading="lazy"
            onError={() => setFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <div
            className="flex h-full w-full items-center justify-center text-xs font-semibold text-slate-500 dark:text-slate-400"
            style={{ backgroundColor: `${fallbackColor}14` }}
          >
            Photo placeholder
          </div>
        )}
      </div>
      <div className="px-4 py-2.5 text-xs font-medium text-slate-600 dark:text-slate-300">
        {caption}
      </div>
    </div>
  );
}

export function ClubDetailPage() {
  const { slug } = useParams();
  const [club, setClub] = useState<Club | null>(null);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const content = getClubContent(slug);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const allClubs = await listClubs();
      const matched = allClubs.find((c) => c.slug.toLowerCase() === (slug || "").toLowerCase());
      if (!matched) {
        setError("Club not found.");
        setClub(null);
        return;
      }
      setClub(matched);
      const clubEvents = await listEvents({ club_id: matched.id });
      setEvents(clubEvents);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not load club page.");
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) return <PageSkeleton />;
  if (error || !club) {
    return (
      <div className="space-y-4">
        <Link
          to="/clubs"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] dark:text-blue-400"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to clubs
        </Link>
        <ErrorBanner message={error || "Club not found."} onRetry={load} />
      </div>
    );
  }

  const color = getClubColor(club.name, club.color);
  const totalSeatsReserved = events.reduce((acc, ev) => acc + ev.total_reserved, 0);
  const famousEvents = [...events].sort((a, b) => b.total_reserved - a.total_reserved).slice(0, 4);

  return (
    <div className="space-y-8 animate-fade-up">
      <Link
        to="/clubs"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-[#1D4ED8] dark:text-slate-400 dark:hover:text-blue-400"
      >
        <ArrowLeft className="h-4 w-4" />
        All ESTIN clubs
      </Link>

      {/* Hero */}
      <div className={`overflow-hidden ${THEME_TOKENS.surfaceCard}`}>
        <div className="h-2.5 w-full" style={{ backgroundColor: color }} />
        <div className="flex flex-wrap items-center justify-between gap-6 p-6 sm:p-8">
          <div className="flex items-center gap-5">
            <ClubLogo name={club.name} fallbackColor={color} sizeClass="h-16 w-16 rounded-2xl" />
            <div>
              <span
                className="inline-block rounded-full px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white"
                style={{ backgroundColor: color }}
              >
                ESTIN Club
              </span>
              <h1 className="font-display mt-1.5 text-3xl font-bold text-slate-900 dark:text-white">
                {club.name}
              </h1>
              <p className="mt-1 max-w-xl text-sm text-slate-600 dark:text-slate-300">
                {content?.tagline || club.description}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <AnimatedCounter value={events.length} label="Events" accentColor={color} />
            <AnimatedCounter value={totalSeatsReserved} label="Reserved" accentColor={color} />
          </div>
        </div>
      </div>

      {/* About & Mission (hidden if empty) */}
      {(content?.about || content?.mission) && (
        <div className="grid gap-5 md:grid-cols-2">
          {content.about && (
            <div className={`p-6 ${THEME_TOKENS.surfaceCard}`}>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                About {club.name}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {content.about}
              </p>
            </div>
          )}
          {content.mission && (
            <div className={`p-6 ${THEME_TOKENS.surfaceCard}`}>
              <h2 className="font-display flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                <Target className="h-4 w-4" style={{ color }} />
                Our Mission
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {content.mission}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Famous Events Horizontal Carousel */}
      {famousEvents.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
              <Sparkles className="h-4 w-4" style={{ color }} />
              Famous Events
            </h2>
          </div>
          <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2">
            {famousEvents.map((ev) => (
              <Link
                key={ev.id}
                to={`/events/${ev.id}`}
                className={`min-w-[250px] max-w-[270px] shrink-0 snap-start overflow-hidden ${THEME_TOKENS.surfaceInteractive}`}
              >
                <div className="h-1.5 w-full" style={{ backgroundColor: color }} />
                <div className="p-4">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span>{new Date(ev.starts_at).toLocaleDateString()}</span>
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      {ev.total_reserved} attendees
                    </span>
                  </div>
                  <h3 className="font-display mt-2 truncate text-sm font-bold text-slate-900 dark:text-white">
                    {ev.title}
                  </h3>
                  <div className="mt-1 flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                    <MapPin className="h-3 w-3 shrink-0" />
                    <span className="truncate">{ev.venue}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Live Upcoming Events from API */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Events by {club.name}
          </h2>
          <Link
            to={`/events?club=${club.id}`}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline dark:text-blue-400"
          >
            View in directory
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {events.length === 0 ? (
          <div className={`p-8 text-center text-sm text-slate-500 ${THEME_TOKENS.surfaceCard}`}>
            No events scheduled for {club.name} yet.
          </div>
        ) : (
          <div className="space-y-3">
            {events.map((ev) => (
              <div
                key={ev.id}
                className={`flex flex-wrap items-center justify-between gap-4 p-4 ${THEME_TOKENS.surfaceCard}`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-base font-bold text-slate-900 dark:text-white">
                      {ev.title}
                    </span>
                    <EventTypeBadge type={ev.event_type} />
                    <SeatsBadge remaining={ev.total_remaining} />
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays className="h-3.5 w-3.5" />
                      {new Date(ev.starts_at).toLocaleString()}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {ev.venue}
                    </span>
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
      </section>

      {/* Team / Bureau Section (hidden if empty) */}
      {content?.team && content.team.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
            <Users className="h-4 w-4" style={{ color }} />
            Bureau &amp; Team
          </h2>
          <div className="grid gap-4 sm:grid-cols-3">
            {content.team.map((member) => (
              <div key={member.name} className={`p-4 ${THEME_TOKENS.surfaceCard}`}>
                <div className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  {member.name}
                </div>
                <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {member.role}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Gallery (hidden if empty) */}
      {content?.gallery && content.gallery.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Past Highlights
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {content.gallery.map((item) => (
              <GalleryImage
                key={item.src}
                src={item.src}
                caption={item.caption}
                fallbackColor={color}
              />
            ))}
          </div>
        </section>
      )}

      {/* Contact / Socials (hidden if empty) */}
      {content?.socials && (
        <section
          className={`flex flex-wrap items-center justify-between gap-4 p-5 ${THEME_TOKENS.surfaceCard}`}
        >
          <div>
            <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              Connect with {club.name}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Questions about upcoming events or membership?
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {content.socials.email && (
              <a
                href={`mailto:${content.socials.email}`}
                className={`px-3.5 py-2 text-xs ${THEME_TOKENS.secondaryButton}`}
              >
                <Mail className="h-3.5 w-3.5" />
                {content.socials.email}
              </a>
            )}
            {content.socials.instagram && (
              <a
                href={content.socials.instagram}
                target="_blank"
                rel="noreferrer"
                className={`px-3.5 py-2 text-xs ${THEME_TOKENS.secondaryButton}`}
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Instagram
              </a>
            )}
            {content.socials.github && (
              <a
                href={content.socials.github}
                target="_blank"
                rel="noreferrer"
                className={`px-3.5 py-2 text-xs ${THEME_TOKENS.secondaryButton}`}
              >
                <ExternalLink className="h-3.5 w-3.5" />
                GitHub
              </a>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
