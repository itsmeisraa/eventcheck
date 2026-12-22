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
import { EditorialBackdrop } from "../components/EditorialBackdrop";
import { ErrorBanner } from "../components/ErrorBanner";
import { Lanyard } from "../components/Lanyard";
import { PageSkeleton } from "../components/LoadingSkeleton";
import { EventTypeBadge, SeatsBadge } from "../components/StatusBadge";
import { getClubContent } from "../content/clubs";
import { useTheme } from "../context/ThemeContext";
import { listClubs, listEvents } from "../services/eventsApi";
import { getClubColor, getClubLogo, THEME_TOKENS } from "../theme/colors";
import type { Club, EventItem } from "../types/api";
import { renderClubBadgeDataUrls } from "../utils/passArt";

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
      <div className="relative h-44 w-full bg-[#FBF5E9] dark:bg-[#0B1020]">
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
            className="flex h-full w-full items-center justify-center text-xs font-semibold text-[#5D6485] dark:text-[#98A3C7]"
            style={{ backgroundColor: `${fallbackColor}18` }}
          >
            Image unavailable
          </div>
        )}
      </div>
      <div className="px-4 py-2.5 text-xs font-medium text-[#5D6485] dark:text-[#98A3C7]">
        {caption}
      </div>
    </div>
  );
}

export function ClubDetailPage() {
  const { slug } = useParams();
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const [club, setClub] = useState<Club | null>(null);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [badgeArt, setBadgeArt] = useState<{ front: string; back: string } | null>(null);
  const [lanyardFailed, setLanyardFailed] = useState(false);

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
      const message =
        err && typeof err === "object" && "message" in err && typeof err.message === "string"
          ? err.message
          : "Could not load club page.";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!club || typeof document === "undefined") return;
    let active = true;
    setLanyardFailed(false);
    const totalReserved = events.reduce((acc, ev) => acc + ev.total_reserved, 0);
    renderClubBadgeDataUrls({
      name: club.name,
      tagline: content?.tagline || club.description || "Official ESTIN student club",
      color: getClubColor(club.name, club.color),
      logoUrl: getClubLogo(club.name),
      eventsCount: events.length,
      reservedCount: totalReserved,
      dark: isDark,
    })
      .then((urls) => {
        if (active) setBadgeArt(urls);
      })
      .catch(() => {
        if (active) setBadgeArt(null);
      });
    return () => {
      active = false;
    };
  }, [club, events, content?.tagline, isDark]);

  if (loading) return <PageSkeleton />;
  if (error || !club) {
    return (
      <div className="space-y-4">
        <Link
          to="/clubs"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B8F78] hover:underline dark:text-[#2DD4B5]"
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
  const famousFromContent = content?.famousEvents || [];
  const hasSocials = Boolean(
    content?.socials && (content.socials.email || content.socials.instagram || content.socials.github),
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          to="/clubs"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#535D7C] transition hover:text-[#0F1B44] dark:text-[#98A3C7] dark:hover:text-[#EAF0FF]"
        >
          <ArrowLeft className="h-4 w-4" />
          All ESTIN clubs
        </Link>
      </div>

      {/* Editorial club hero featuring this club's custom interactive 3D swinging Lanyard badge */}
      <div className={`relative overflow-hidden ${THEME_TOKENS.surfaceCard}`}>
        <div className="h-2 w-full" style={{ backgroundColor: color }} />
        <EditorialBackdrop variant="subtle" />

        <div className="relative z-10 grid items-center gap-8 p-6 sm:p-8 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#E8DFCB] bg-white/95 px-3.5 py-1 text-xs font-semibold text-[#535D7C] shadow-sm dark:border-[#232C4D] dark:bg-[#0B1020] dark:text-[#98A3C7]">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: color }}
                aria-hidden="true"
              />
              Official ESTIN Club
            </div>

            <div className="flex items-center gap-4">
              <div className="rounded-2xl border border-[#E8DFCB] bg-white p-1.5 shadow-[0_8px_20px_rgba(15,27,68,0.06)] dark:border-[#232C4D] dark:bg-[#0B1020]">
                <ClubLogo name={club.name} fallbackColor={color} sizeClass="h-14 w-14 rounded-xl" />
              </div>
              <div>
                <h1 className="font-display text-3xl font-bold tracking-tight text-[#0F1B44] sm:text-4xl dark:text-[#EAF0FF]">
                  {club.name}
                </h1>
                <p className="mt-1 max-w-xl text-sm leading-relaxed text-[#535D7C] sm:text-base dark:text-[#98A3C7]">
                  {content?.tagline || club.description}
                </p>
              </div>
            </div>

            <div className="grid max-w-sm grid-cols-2 gap-6 border-t border-[#E8DFCB] pt-5 dark:border-[#232C4D]">
              <div>
                <div
                  className="font-display text-3xl font-bold tabular-nums"
                  style={{ color }}
                >
                  {events.length}
                </div>
                <div className="mt-0.5 text-xs font-medium text-[#535D7C] dark:text-[#98A3C7]">
                  Events hosted
                </div>
              </div>
              <div>
                <div className="font-display text-3xl font-bold tabular-nums text-[#0F1B44] dark:text-[#EAF0FF]">
                  {totalSeatsReserved}
                </div>
                <div className="mt-0.5 text-xs font-medium text-[#535D7C] dark:text-[#98A3C7]">
                  Seats reserved
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to={`/events?club=${club.id}`}
                className={`px-5 py-2.5 text-sm ${THEME_TOKENS.primaryButton}`}
              >
                <Ticket className="h-4 w-4" />
                Browse {club.name} events
              </Link>
              <Link
                to="/clubs"
                className={`px-5 py-2.5 text-sm ${THEME_TOKENS.secondaryButton}`}
              >
                All clubs
              </Link>
            </div>
          </div>

          {/* Right column: Per-club 3D swinging Lanyard badge */}
          <div className="flex flex-col items-center lg:col-span-5">
            {!lanyardFailed && badgeArt?.front ? (
              <div className="relative h-[400px] w-full max-w-[340px] sm:h-[430px]">
                <Lanyard
                  frontImage={badgeArt.front}
                  backImage={badgeArt.back}
                  orientation="portrait"
                  finish="glossy"
                  cornerRadius={0.22}
                  size={0.62}
                  strapLength={0.34}
                  strapColor={color}
                  cardColor={isDark ? "#131A33" : "#FFFFFF"}
                  metal={isDark ? "silver" : "graphite"}
                  breeze={0.45}
                  interactive
                  intro
                  onError={() => setLanyardFailed(true)}
                />
                <p className="pointer-events-none absolute bottom-1 left-0 right-0 text-center text-[11px] font-medium text-[#535D7C] dark:text-[#98A3C7]">
                  Drag, swing, or click the {club.name} badge to flip
                </p>
              </div>
            ) : (
              <div className="w-full max-w-[260px] overflow-hidden rounded-[20px] border border-[#E8DFCB] bg-white shadow-[0_18px_40px_rgba(15,27,68,0.1)] dark:border-[#232C4D] dark:bg-[#0B1020]">
                <div className="px-5 py-4 text-center text-white" style={{ backgroundColor: color }}>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-widest opacity-90">
                    Official Club Pass
                  </span>
                </div>
                <div className="flex flex-col items-center p-6 text-center">
                  <ClubLogo name={club.name} fallbackColor={color} sizeClass="h-16 w-16 rounded-2xl" />
                  <h3 className="mt-3 font-display text-xl font-bold text-[#0F1B44] dark:text-[#EAF0FF]">
                    {club.name}
                  </h3>
                  <p className="mt-1 text-xs text-[#535D7C] dark:text-[#98A3C7]">
                    {events.length} events · {totalSeatsReserved} seats reserved
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* About & Mission (hidden if empty) */}
      {(content?.about || content?.mission) && (
        <div className="grid gap-5 md:grid-cols-2">
          {content.about && (
            <div className={`p-6 ${THEME_TOKENS.surfaceCard}`}>
              <h2 className="font-display text-base font-bold text-[#141A45] dark:text-[#EAF0FF]">
                About {club.name}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#5D6485] dark:text-[#98A3C7]">
                {content.about}
              </p>
            </div>
          )}
          {content.mission && (
            <div className={`p-6 ${THEME_TOKENS.surfaceCard}`}>
              <h2 className="flex items-center gap-2 font-display text-base font-bold text-[#141A45] dark:text-[#EAF0FF]">
                <Target className="h-4 w-4" style={{ color }} />
                Mission
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#5D6485] dark:text-[#98A3C7]">
                {content.mission}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Famous Events (from club profile content, hidden if empty) */}
      {famousFromContent.length > 0 && (
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#141A45] dark:text-[#EAF0FF]">
            <Sparkles className="h-4 w-4" style={{ color }} />
            Famous Events
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {famousFromContent.map((eventName) => (
              <div
                key={eventName}
                className={`flex items-center gap-3 overflow-hidden ${THEME_TOKENS.surfaceCard} p-4`}
              >
                <span
                  className="h-8 w-1 shrink-0 rounded-full"
                  style={{ backgroundColor: color }}
                />
                <span className="font-display text-sm font-bold text-[#141A45] dark:text-[#EAF0FF]">
                  {eventName}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Live Club Events */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-[#141A45] dark:text-[#EAF0FF]">
            Events by {club.name}
          </h2>
          <Link
            to={`/events?club=${club.id}`}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B8F78] hover:underline dark:text-[#2DD4B5]"
          >
            View in directory
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {events.length === 0 ? (
          <div className={`p-8 text-center text-sm text-[#5D6485] dark:text-[#98A3C7] ${THEME_TOKENS.surfaceCard}`}>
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
                    <span className="font-display text-base font-bold text-[#141A45] dark:text-[#EAF0FF]">
                      {ev.title}
                    </span>
                    <EventTypeBadge type={ev.event_type} />
                    <SeatsBadge remaining={ev.total_remaining} total={ev.total_quota} />
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-4 text-xs text-[#5D6485] dark:text-[#98A3C7]">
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

      {/* Team (hidden if empty) */}
      {content?.team && content.team.length > 0 && (
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#141A45] dark:text-[#EAF0FF]">
            <Users className="h-4 w-4" style={{ color }} />
            Team &amp; Bureau
          </h2>
          <div className="grid gap-4 sm:grid-cols-3">
            {content.team.map((member) => (
              <div key={member.name} className={`p-4 ${THEME_TOKENS.surfaceCard}`}>
                <div className="font-display text-sm font-bold text-[#141A45] dark:text-[#EAF0FF]">
                  {member.name}
                </div>
                <div className="mt-0.5 text-xs text-[#5D6485] dark:text-[#98A3C7]">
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
          <h2 className="font-display text-lg font-bold text-[#141A45] dark:text-[#EAF0FF]">
            Gallery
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

      {/* Socials (hidden if empty) */}
      {hasSocials && content?.socials && (
        <section
          className={`flex flex-wrap items-center justify-between gap-4 p-5 ${THEME_TOKENS.surfaceCard}`}
        >
          <div>
            <h2 className="font-display text-sm font-bold text-[#141A45] dark:text-[#EAF0FF]">
              Connect with {club.name}
            </h2>
            <p className="text-xs text-[#5D6485] dark:text-[#98A3C7]">
              Questions about upcoming events or club membership?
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
