import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CalendarDays } from "lucide-react";
import { ClubLogo } from "../components/ClubBadge";
import { ErrorBanner } from "../components/ErrorBanner";
import { PageSkeleton } from "../components/LoadingSkeleton";
import { getClubContent } from "../content/clubs";
import { listClubs, listEvents } from "../services/eventsApi";
import { getClubColor, THEME_TOKENS } from "../theme/colors";
import type { Club, EventItem } from "../types/api";

export function ClubsPage() {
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

  if (loading) return <PageSkeleton />;
  if (error) return <ErrorBanner message={error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#0A9B7E] dark:text-[#2DD4B5]">
            Official student clubs
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#0F1B44] sm:text-3xl dark:text-[#EAF0FF]">
            ESTIN Student Clubs
          </h2>
          <p className="mt-1 text-sm text-[#535D7C] dark:text-[#98A3C7]">
            Explore each club&apos;s interactive 3D badge, mission, flagship events, and free upcoming sessions.
          </p>
        </div>
        <Link to="/events" className={`px-4 py-2 text-xs ${THEME_TOKENS.secondaryButton}`}>
          <CalendarDays className="h-3.5 w-3.5" />
          All events
        </Link>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {clubs.map((club) => {
          const color = getClubColor(club.name, club.color);
          const content = getClubContent(club.slug);
          const clubEventsCount = events.filter((e) => e.club_id === club.id).length;

          return (
            <Link
              key={club.id}
              to={`/clubs/${club.slug}`}
              className={`group flex flex-col justify-between overflow-hidden ${THEME_TOKENS.surfaceInteractive}`}
            >
              <div>
                <div className="h-1.5 w-full" style={{ backgroundColor: color }} />
                <div className="p-5">
                  <div className="flex items-center gap-3.5">
                    <div className="rounded-xl border border-[#E8DFCB] bg-white p-1 shadow-sm dark:border-[#232C4D] dark:bg-[#0B1020]">
                      <ClubLogo
                        name={club.name}
                        fallbackColor={color}
                        sizeClass="h-11 w-11 rounded-lg"
                      />
                    </div>
                    <div>
                      <h3 className="font-display text-lg font-bold text-[#0F1B44] transition group-hover:text-[#0A9B7E] dark:text-[#EAF0FF] dark:group-hover:text-[#2DD4B5]">
                        {club.name}
                      </h3>
                      <span className="text-xs font-medium text-[#535D7C] dark:text-[#98A3C7]">
                        {clubEventsCount} {clubEventsCount === 1 ? "event" : "events"}
                      </span>
                    </div>
                  </div>
                  <p className="mt-3.5 text-sm leading-relaxed text-[#535D7C] dark:text-[#98A3C7]">
                    {content?.tagline || club.description || "Official ESTIN student club."}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-dashed border-[#E8DFCB] px-5 py-3 text-xs font-semibold text-[#0A9B7E] dark:border-[#232C4D] dark:text-[#2DD4B5]">
                <span>Open club &amp; 3D badge</span>
                <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
