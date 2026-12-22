import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CalendarDays } from "lucide-react";
import { ClubLogo } from "../components/ClubBadge";
import { ErrorBanner } from "../components/ErrorBanner";
import { PageSkeleton } from "../components/LoadingSkeleton";
import { getClubContent } from "../content/clubs";
import { ApiError } from "../services/apiClient";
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
      setError(err instanceof ApiError ? err.message : "Could not load ESTIN clubs.");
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
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            ESTIN Student Clubs
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Explore each club&apos;s mission, bureau team, highlights, and free upcoming events.
          </p>
        </div>
        <Link to="/events" className={`px-4 py-2 text-xs ${THEME_TOKENS.secondaryButton}`}>
          <CalendarDays className="h-3.5 w-3.5" />
          All upcoming events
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
                <div className="h-2 w-full" style={{ backgroundColor: color }} />
                <div className="p-5">
                  <div className="flex items-center gap-3.5">
                    <ClubLogo
                      name={club.name}
                      fallbackColor={color}
                      sizeClass="h-12 w-12 rounded-xl"
                    />
                    <div>
                      <h3 className="font-display text-lg font-bold text-slate-900 group-hover:text-[#1D4ED8] dark:text-white dark:group-hover:text-blue-400">
                        {club.name}
                      </h3>
                      <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        {clubEventsCount} {clubEventsCount === 1 ? "event" : "events"}
                      </span>
                    </div>
                  </div>
                  <p className="mt-3.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {content?.tagline || club.description || "Official ESTIN student club."}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3.5 text-xs font-semibold text-[#1D4ED8] dark:border-slate-800 dark:text-blue-400">
                <span>Open club page</span>
                <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
