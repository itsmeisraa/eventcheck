import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, CalendarDays, Users } from "lucide-react";
import { ClubLogo } from "../components/ClubBadge";
import { ContextMeter } from "../components/ContextMeter";
import { EditorialPageHero } from "../components/EditorialPageHero";
import { ErrorBanner } from "../components/ErrorBanner";
import { FadeContent } from "../components/FadeContent";
import { FolderFloat } from "../components/FolderFloat";
import { PageSkeleton } from "../components/LoadingSkeleton";
import { StarBorder } from "../components/StarBorder";
import { getClubContent } from "../content/clubs";
import { useTheme } from "../context/ThemeContext";
import { listClubs, listEvents } from "../services/eventsApi";
import { getClubColor, THEME_TOKENS } from "../theme/colors";
import type { Club, EventItem } from "../types/api";

export function ClubsPage() {
  const navigate = useNavigate();
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const [clubs, setClubs] = useState<Club[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [clubsData, eventsData] = await Promise.all([listClubs(), listEvents()]);
      setClubs(clubsData);
      setEvents(eventsData);
    } catch (err) {
      const message =
        err && typeof err === "object" && "message" in err && typeof err.message === "string"
          ? err.message
          : "Could not load ESTIN clubs.";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const totalQuota = useMemo(() => events.reduce((sum, ev) => sum + ev.total_quota, 0), [events]);
  const totalReserved = useMemo(
    () => events.reduce((sum, ev) => sum + ev.total_reserved, 0),
    [events],
  );

  const seatShareItems = useMemo(
    () =>
      clubs.map((club) => ({
        label: club.name,
        value: events
          .filter((ev) => ev.club_id === club.id)
          .reduce((sum, ev) => sum + ev.total_reserved, 0),
        color: getClubColor(club.name, club.color),
      })),
    [clubs, events],
  );

  const folderItems = useMemo(
    () => clubs.map((club) => ({ label: club.name, value: `/clubs/${club.slug}` })),
    [clubs],
  );

  if (loading) return <PageSkeleton />;
  if (error) return <ErrorBanner message={error} onRetry={load} />;

  return (
    <div className="space-y-4 sm:space-y-6">
      <EditorialPageHero
        accentColor="#2BA5C9"
        eyebrow="Official student clubs"
        title="ESTIN Student Clubs"
        description="Explore each club's interactive 3D badge, mission, flagship events, and free upcoming sessions across campus."
        icon={
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#2BA5C9]/10 text-[#2BA5C9] sm:h-12 sm:w-12 sm:rounded-xl">
            <Users className="h-5 w-5 sm:h-6 sm:w-6" />
          </div>
        }
        stats={[
          { label: "Active clubs", value: clubs.length, accent: true },
          { label: "Events hosted", value: events.length },
          { label: "Seats reserved", value: totalReserved },
        ]}
        actions={
          <StarBorder
            as={Link}
            to="/events"
            color="#0A9B7E"
            trailColor="#2BA5C9"
            backgroundColor={isDark ? "#8FA2FF" : "#14205B"}
            textColor={isDark ? "#0B1020" : "#FFFFFF"}
            borderColor="rgba(255,255,255,0.18)"
            radius={12}
            thickness={1.5}
            duration={4.8}
            trailLength={0.32}
            glow={0.45}
            hover="brighten"
            theme={isDark ? "light" : "dark"}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold"
          >
            <CalendarDays className="h-4 w-4" />
            Browse all events
          </StarBorder>
        }
      />

      {/* Interactive campus seat share (ContextMeter) + quick launcher (FolderFloat) */}
      {clubs.length > 0 && (
        <div className="grid gap-4 sm:gap-5 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <ContextMeter
              title="Campus Seat Share by Club"
              limit={Math.max(totalQuota, totalReserved, 1)}
              items={seatShareItems}
              unit="seats"
              availableLabel="Open seats"
              defaultOpen={false}
            />
          </div>
          <div
            className={`hidden flex-col items-center justify-center overflow-hidden px-4 pb-5 pt-24 sm:px-6 sm:pt-28 lg:col-span-5 lg:flex ${THEME_TOKENS.surfaceCard}`}
          >
            <FolderFloat
              items={folderItems}
              label="Jump to Club"
              sublabel="Tap to open 3D badge"
              trigger="hover"
              defaultOpen={false}
              closeOnSelect
              physics
              drift={0.45}
              onSelect={(path) => navigate(path)}
              folderColor={isDark ? "#232C4D" : "#14205B"}
              frontColor={isDark ? "#2F3C6B" : "#1F2E78"}
              paperColor={isDark ? "#EAF0FF" : "#FBF6EC"}
              itemColor={isDark ? "#131A33" : "#FFFFFF"}
              itemTextColor={isDark ? "#EAF0FF" : "#0F1B44"}
              labelColor="#FFFFFF"
              width={188}
              height={128}
              radius={14}
              spread={124}
              lift={22}
              tilt={6}
              flapAngle={30}
              restAngle={14}
              openDuration={500}
              stagger={40}
              bounce={0.28}
            />
          </div>
        </div>
      )}

      <FadeContent
        effect="fade"
        duration={0.45}
        stagger={0.05}
        trigger="mount"
        className="grid gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3"
      >
        {clubs.map((club) => {
          const color = getClubColor(club.name, club.color);
          const content = getClubContent(club.slug);
          const clubEvents = events.filter((e) => e.club_id === club.id);
          const clubReserved = clubEvents.reduce((sum, ev) => sum + ev.total_reserved, 0);

          return (
            <Link
              key={club.id}
              to={`/clubs/${club.slug}`}
              className={`group flex flex-col justify-between overflow-hidden ${THEME_TOKENS.surfaceInteractive}`}
            >
              <div>
                <div className="h-1.5 w-full sm:h-2" style={{ backgroundColor: color }} />
                {content?.gallery?.[0] && (
                  <img
                    src={content.gallery[0].src}
                    alt=""
                    loading="lazy"
                    className="h-36 w-full object-cover sm:h-44"
                  />
                )}
                <div className="p-3.5 sm:p-6">
                  <div className="flex items-center gap-3 sm:gap-3.5">
                    <div className="rounded-xl border border-[#E8DFCB] bg-white p-1 shadow-[0_6px_16px_rgba(15,27,68,0.05)] sm:rounded-2xl sm:p-1.5 dark:border-[#232C4D] dark:bg-[#0B1020]">
                      <ClubLogo
                        name={club.name}
                        fallbackColor={color}
                        sizeClass="h-10 w-10 rounded-lg sm:h-12 sm:w-12 sm:rounded-xl"
                      />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-display text-lg font-bold text-[#0F1B44] transition group-hover:text-[#0A9B7E] sm:text-xl dark:text-[#EAF0FF] dark:group-hover:text-[#2DD4B5]">
                        {club.name}
                      </h3>
                      <span className="text-[11px] font-medium text-[#535D7C] sm:text-xs dark:text-[#98A3C7]">
                        Official ESTIN Club
                      </span>
                    </div>
                  </div>
                  <p className="mt-2.5 line-clamp-1 text-xs leading-relaxed text-[#535D7C] sm:mt-4 sm:line-clamp-none sm:text-sm dark:text-[#98A3C7]">
                    {content?.tagline || club.description || "Official ESTIN student club."}
                  </p>
                  <div className="mt-2.5 grid grid-cols-2 gap-3 border-t border-[#E8DFCB] pt-2.5 sm:mt-4 sm:gap-4 sm:pt-4 dark:border-[#232C4D]">
                    <div>
                      <div
                        className="font-display text-lg font-bold tabular-nums sm:text-xl"
                        style={{ color }}
                      >
                        {clubEvents.length}
                      </div>
                      <div className="text-[11px] font-medium text-[#535D7C] dark:text-[#98A3C7]">
                        Events
                      </div>
                    </div>
                    <div>
                      <div className="font-display text-lg font-bold tabular-nums text-[#0F1B44] sm:text-xl dark:text-[#EAF0FF]">
                        {clubReserved}
                      </div>
                      <div className="text-[11px] font-medium text-[#535D7C] dark:text-[#98A3C7]">
                        Seats reserved
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-dashed border-[#E8DFCB] px-3.5 py-2 text-xs font-semibold text-[#0A9B7E] sm:px-5 sm:py-3 dark:border-[#232C4D] dark:text-[#2DD4B5]">
                <span>Open club &amp; 3D badge</span>
                <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
              </div>
            </Link>
          );
        })}
      </FadeContent>
    </div>
  );
}
