import { useCallback, useEffect, useState } from "react";
import { CalendarCheck2, CalendarDays, Eye, Ticket, Users, Wallet } from "lucide-react";
import { KpiCards } from "../components/charts/KpiCards";
import { ClubLogo } from "../components/ClubBadge";
import { ErrorBanner } from "../components/ErrorBanner";
import { PageSkeleton } from "../components/LoadingSkeleton";
import { getAdminDashboard } from "../services/dashboardApi";
import { formatDzd, getClubColor, THEME_TOKENS } from "../theme/colors";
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
      const message =
        err && typeof err === "object" && "message" in err && typeof err.message === "string"
          ? err.message
          : "Could not load clubs overview.";
      setError(message);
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#0A9B7E] dark:text-[#2DD4B5]">
            Campus oversight
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#0F1B44] sm:text-3xl dark:text-[#EAF0FF]">
            Clubs Overview
          </h2>
        </div>
        <div className="inline-flex items-center gap-2 rounded-full border border-[#E8DFCB] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0F1B44] shadow-sm dark:border-[#232C4D] dark:bg-[#131A33] dark:text-[#EAF0FF]">
          <Eye className="h-3.5 w-3.5 text-[#0A9B7E] dark:text-[#2DD4B5]" />
          Read-only · {data.clubs.length} clubs
        </div>
      </div>

      <KpiCards totals={data.totals} />

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {data.clubs.map((club) => {
          const color = getClubColor(club.club_name, club.club_color);
          return (
            <div key={club.club_id} className={`overflow-hidden ${THEME_TOKENS.surfaceCard}`}>
              <div className="h-1.5 w-full" style={{ backgroundColor: color }} />
              <div className="space-y-4 p-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <ClubLogo
                      name={club.club_name}
                      fallbackColor={color}
                      sizeClass="h-11 w-11 rounded-xl"
                    />
                    <h2 className="font-display text-lg font-bold text-[#141A45] dark:text-[#EAF0FF]">
                      {club.club_name}
                    </h2>
                  </div>
                  {club.over_budget && (
                    <span className="rounded-md border border-[#D6423A]/30 bg-[#D6423A]/10 px-2 py-0.5 text-[10px] font-bold uppercase text-[#D6423A]">
                      Over budget
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-lg border border-[#E8DFCB] bg-[#FBF5E9] p-3 dark:border-[#232C4D] dark:bg-[#0B1020]">
                    <div className="flex items-center gap-1.5 text-[#5D6485] dark:text-[#98A3C7]">
                      <CalendarDays className="h-3.5 w-3.5" />
                      Events
                    </div>
                    <div className="mt-1 font-display text-base font-bold tabular-nums text-[#141A45] dark:text-[#EAF0FF]">
                      {club.events}
                    </div>
                  </div>
                  <div className="rounded-lg border border-[#E8DFCB] bg-[#FBF5E9] p-3 dark:border-[#232C4D] dark:bg-[#0B1020]">
                    <div className="flex items-center gap-1.5 text-[#5D6485] dark:text-[#98A3C7]">
                      <Users className="h-3.5 w-3.5" />
                      Participants
                    </div>
                    <div className="mt-1 font-display text-base font-bold tabular-nums text-[#141A45] dark:text-[#EAF0FF]">
                      {club.participants}
                    </div>
                  </div>
                  <div className="rounded-lg border border-[#E8DFCB] bg-[#FBF5E9] p-3 dark:border-[#232C4D] dark:bg-[#0B1020]">
                    <div className="flex items-center gap-1.5 text-[#5D6485] dark:text-[#98A3C7]">
                      <Ticket className="h-3.5 w-3.5" />
                      Reservations
                    </div>
                    <div className="mt-1 font-display text-base font-bold tabular-nums text-[#141A45] dark:text-[#EAF0FF]">
                      {club.reservations}
                    </div>
                  </div>
                  <div className="rounded-lg border border-[#E8DFCB] bg-[#FBF5E9] p-3 dark:border-[#232C4D] dark:bg-[#0B1020]">
                    <div className="flex items-center gap-1.5 text-[#5D6485] dark:text-[#98A3C7]">
                      <CalendarCheck2 className="h-3.5 w-3.5" />
                      Check-ins
                    </div>
                    <div className="mt-1 font-display text-base font-bold tabular-nums text-[#141A45] dark:text-[#EAF0FF]">
                      {club.checkins}
                    </div>
                  </div>
                </div>

                {(club.budget_dzd || club.spent_dzd) && (
                  <div className="flex items-center justify-between border-t border-[#E8DFCB] pt-3 text-xs dark:border-[#232C4D]">
                    <span className="inline-flex items-center gap-1.5 text-[#5D6485] dark:text-[#98A3C7]">
                      <Wallet className="h-3.5 w-3.5" />
                      Spent / Budget
                    </span>
                    <span
                      className={`font-semibold tabular-nums ${
                        club.over_budget ? "text-[#D6423A]" : "text-[#141A45] dark:text-[#EAF0FF]"
                      }`}
                    >
                      {formatDzd(club.spent_dzd || "0")} / {formatDzd(club.budget_dzd || "0")}
                    </span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
