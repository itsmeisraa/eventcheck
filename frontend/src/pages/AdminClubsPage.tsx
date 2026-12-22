import { useCallback, useEffect, useState } from "react";
import { CalendarCheck2, CalendarDays, Eye, Ticket, Users } from "lucide-react";
import { KpiCards } from "../components/charts/KpiCards";
import { ClubLogo } from "../components/ClubBadge";
import { ErrorBanner } from "../components/ErrorBanner";
import { PageSkeleton } from "../components/LoadingSkeleton";
import { ApiError } from "../services/apiClient";
import { getAdminDashboard } from "../services/dashboardApi";
import { getClubColor, THEME_TOKENS } from "../theme/colors";
import type { AdminDashboard } from "../types/api";

/** Admin read-only overview of all ESTIN clubs (no write actions permitted). */
export function AdminClubsPage() {
  const [data, setData] = useState<AdminDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await getAdminDashboard());
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not load clubs overview.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) return <PageSkeleton />;
  if (error || !data) return <ErrorBanner message={error || "No data"} onRetry={load} />;

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-[#111C33] dark:text-slate-200">
          <Eye className="h-3.5 w-3.5 text-[#1D4ED8] dark:text-blue-400" />
          Admin Read-Only Club Directory ({data.clubs.length} clubs)
        </div>
      </div>

      <KpiCards totals={data.totals} />

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {data.clubs.map((club) => {
          const color = getClubColor(club.club_name, club.club_color);
          return (
            <div key={club.club_id} className={`overflow-hidden ${THEME_TOKENS.surfaceCard}`}>
              <div className="h-2 w-full" style={{ backgroundColor: color }} />
              <div className="space-y-4 p-5">
                <div className="flex items-center gap-3">
                  <ClubLogo
                    name={club.club_name}
                    fallbackColor={color}
                    sizeClass="h-11 w-11 rounded-xl"
                  />
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    {club.club_name}
                  </h2>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl bg-slate-50 p-3 dark:bg-[#0D162B]">
                    <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                      <CalendarDays className="h-3.5 w-3.5" />
                      Events
                    </div>
                    <div className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                      {club.events}
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3 dark:bg-[#0D162B]">
                    <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                      <Users className="h-3.5 w-3.5" />
                      Participants
                    </div>
                    <div className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                      {club.participants}
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3 dark:bg-[#0D162B]">
                    <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                      <Ticket className="h-3.5 w-3.5" />
                      Reservations
                    </div>
                    <div className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                      {club.reservations}
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3 dark:bg-[#0D162B]">
                    <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                      <CalendarCheck2 className="h-3.5 w-3.5" />
                      Check-ins
                    </div>
                    <div className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                      {club.checkins}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
