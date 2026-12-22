import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowLeft, RefreshCw } from "lucide-react";
import { AttendanceHeatmap } from "../components/charts/AttendanceHeatmap";
import { KpiCards } from "../components/charts/KpiCards";
import { ClubLogo } from "../components/ClubBadge";
import { ErrorBanner } from "../components/ErrorBanner";
import { PageSkeleton } from "../components/LoadingSkeleton";
import { MiniProgressRing } from "../components/MiniProgressRing";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../services/apiClient";
import { getAdminDashboard, getClubDashboard, getEventDashboard } from "../services/dashboardApi";
import { getClubColor, THEME_TOKENS } from "../theme/colors";
import type { AdminDashboard, ClubDashboard, EventDashboard } from "../types/api";

export function DashboardPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";
  const [searchParams, setSearchParams] = useSearchParams();

  const rawEventId = searchParams.get("event");
  const parsedEventId = rawEventId ? Number(rawEventId) : null;
  const eventId =
    parsedEventId !== null && Number.isInteger(parsedEventId) && parsedEventId > 0
      ? parsedEventId
      : null;

  const [adminData, setAdminData] = useState<AdminDashboard | null>(null);
  const [clubData, setClubData] = useState<ClubDashboard | null>(null);
  const [eventData, setEventData] = useState<EventDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    setAdminData(null);
    setClubData(null);
    setEventData(null);
    try {
      if (eventId) {
        setEventData(await getEventDashboard(eventId));
      } else if (isAdmin) {
        setAdminData(await getAdminDashboard());
      } else {
        setClubData(await getClubDashboard());
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not load dashboard data.");
    } finally {
      setLoading(false);
    }
  }, [eventId, isAdmin]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) return <PageSkeleton />;
  if (!eventData && !adminData && !clubData) {
    return (
      <ErrorBanner message={error || "No dashboard data available."} onRetry={() => void load()} />
    );
  }

  const refreshButton = (
    <button
      type="button"
      onClick={() => void load()}
      className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
    >
      <RefreshCw className="h-3.5 w-3.5" />
      Refresh
    </button>
  );

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {eventData ? (
            <button
              type="button"
              onClick={() => setSearchParams({})}
              className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-3.5 py-1 text-xs font-semibold text-white transition hover:bg-slate-800 dark:bg-indigo-500"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              All events
            </button>
          ) : (
            <span className="rounded-full bg-slate-900 px-3.5 py-1 text-xs font-semibold text-white dark:bg-indigo-500">
              {isAdmin
                ? "Admin · All clubs (read-only)"
                : `${clubData?.club_name || "Club"} dashboard`}
            </span>
          )}
        </div>
        {refreshButton}
      </div>

      {error && <ErrorBanner message={error} onRetry={() => void load()} />}

      {eventData && <EventBreakdown data={eventData} />}

      {adminData && (
        <>
          <KpiCards totals={adminData.totals} />
          <div className={`p-6 ${THEME_TOKENS.surfaceCard}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Club comparison
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Events, participants, reservations, and check-ins per club
                </p>
              </div>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {adminData.clubs.length} clubs
              </span>
            </div>

            {adminData.clubs.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">No clubs found.</p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-100 text-xs text-slate-500 dark:border-slate-800">
                    <tr>
                      <th className="py-3 pr-4 font-semibold">Club</th>
                      <th className="py-3 pr-4 font-semibold">Events</th>
                      <th className="py-3 pr-4 font-semibold">Participants</th>
                      <th className="py-3 pr-4 font-semibold">Reservations</th>
                      <th className="py-3 font-semibold">Check-ins</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {adminData.clubs.map((club) => (
                      <tr
                        key={club.club_id}
                        className="transition hover:bg-slate-50/60 dark:hover:bg-slate-800/30"
                      >
                        <td className="py-3.5 pr-4">
                          <div className="flex items-center gap-2.5">
                            <ClubLogo
                              name={club.club_name}
                              fallbackColor={getClubColor(club.club_name, club.club_color)}
                              sizeClass="h-8 w-8 rounded-lg"
                            />
                            <span className="font-semibold text-slate-900 dark:text-white">
                              {club.club_name}
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 pr-4 font-semibold tabular-nums">{club.events}</td>
                        <td className="py-3.5 pr-4 font-semibold tabular-nums">
                          {club.participants}
                        </td>
                        <td className="py-3.5 pr-4 font-semibold tabular-nums">
                          {club.reservations}
                        </td>
                        <td className="py-3.5 font-semibold tabular-nums">{club.checkins}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {clubData && (
        <>
          <KpiCards totals={clubData.totals} />
          <div className={`p-6 ${THEME_TOKENS.surfaceCard}`}>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Participation by event
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Select an event to see its category breakdown
              </p>
            </div>

            {clubData.events.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
                No events found yet. Once events are created, participation will appear here.
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-100 text-xs text-slate-500 dark:border-slate-800">
                    <tr>
                      <th className="py-3 pr-4 font-semibold">Event</th>
                      <th className="py-3 pr-4 font-semibold">Date</th>
                      <th className="py-3 pr-4 font-semibold">Reservations</th>
                      <th className="py-3 pr-4 font-semibold">Check-ins</th>
                      <th className="py-3 font-semibold">Remaining quota</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {clubData.events.map((event) => (
                      <tr
                        key={event.event_id}
                        onClick={() => setSearchParams({ event: String(event.event_id) })}
                        className="cursor-pointer transition hover:bg-slate-50/60 dark:hover:bg-slate-800/30"
                      >
                        <td className="py-3.5 pr-4">
                          <div className="font-semibold text-slate-900 dark:text-white">
                            {event.title}
                          </div>
                          <div className="mt-0.5 text-xs text-slate-500">{event.venue}</div>
                        </td>
                        <td className="py-3.5 pr-4 text-xs text-slate-600 dark:text-slate-300">
                          {new Date(event.starts_at).toLocaleDateString()}
                        </td>
                        <td className="py-3.5 pr-4 font-semibold tabular-nums">
                          {event.reservations}
                        </td>
                        <td className="py-3.5 pr-4 font-semibold tabular-nums">{event.checkins}</td>
                        <td className="py-3.5 font-semibold tabular-nums">
                          {event.remaining_quota}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          <AttendanceHeatmap events={clubData.events} />
        </>
      )}
    </div>
  );
}

function EventBreakdown({ data }: { data: EventDashboard }) {
  return (
    <>
      <KpiCards totals={data.totals} />
      <div className={`p-6 ${THEME_TOKENS.surfaceCard}`}>
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Categories — {data.title}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Reserved seats and remaining quota per category
          </p>
        </div>

        {data.categories.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
            No ticket categories have been published for this event yet.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
            {data.categories.map((category) => (
              <div
                key={category.category_id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div className="flex items-center gap-3">
                  <MiniProgressRing
                    value={category.reserved_count}
                    max={category.quota}
                    color="#1D4ED8"
                  />
                  <div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-white">
                      {category.name}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {category.reserved_count} reserved · {category.remaining} remaining
                    </div>
                  </div>
                </div>
                <div className="text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-200">
                  {category.reserved_count} / {category.quota}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
