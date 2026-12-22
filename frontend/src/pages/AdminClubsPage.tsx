import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Building2, Wallet } from "lucide-react";
import { KpiCards } from "../components/charts/KpiCards";
import { ClubLogo } from "../components/ClubBadge";
import { ContextMeter } from "../components/ContextMeter";
import { EditorialPageHero } from "../components/EditorialPageHero";
import { ErrorBanner } from "../components/ErrorBanner";
import { FadeContent } from "../components/FadeContent";
import { PageSkeleton } from "../components/LoadingSkeleton";
import { StarBorder } from "../components/StarBorder";
import { useTheme } from "../context/ThemeContext";
import { getAdminDashboard } from "../services/dashboardApi";
import { formatDzd, getClubColor, THEME_TOKENS } from "../theme/colors";
import type { AdminDashboard } from "../types/api";

/** Admin read-only overview of all ESTIN clubs (no write actions permitted). */
export function AdminClubsPage() {
  const { theme } = useTheme();
  const isDark = theme === "dark";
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

  const budgetStats = useMemo(() => {
    if (!data) return { totalBudget: 0, items: [] };
    const totalBudget = data.clubs.reduce((sum, c) => sum + Number(c.budget_dzd || 0), 0);
    const totalSpent = data.clubs.reduce((sum, c) => sum + Number(c.spent_dzd || 0), 0);
    return {
      totalBudget: Math.max(totalBudget, totalSpent),
      items: data.clubs.map((c) => ({
        label: c.club_name,
        value: Number(c.spent_dzd || 0),
        color: getClubColor(c.club_name, c.club_color),
      })),
    };
  }, [data]);

  if (loading) return <PageSkeleton />;
  if (error || !data) return <ErrorBanner message={error || "No data"} onRetry={load} />;

  return (
    <div className="space-y-6">
      <EditorialPageHero
        accentColor="#14205B"
        eyebrow="Campus oversight · Read-only"
        title="Clubs Overview"
        description="Read-only summary of events, reservations, entrance check-ins, and budgets across every official ESTIN club."
        icon={
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#14205B]/10 text-[#14205B] dark:bg-[#8FA2FF]/15 dark:text-[#8FA2FF]">
            <Building2 className="h-6 w-6" />
          </div>
        }
        stats={[
          { label: "Clubs", value: data.clubs.length, accent: true },
          { label: "Total events", value: data.totals.events },
          { label: "Reservations", value: data.totals.reservations },
          { label: "Check-ins", value: data.totals.checkins },
        ]}
        actions={
          <StarBorder
            as={Link}
            to="/dashboard"
            color="#0A9B7E"
            trailColor="#8FA2FF"
            backgroundColor={isDark ? "#8FA2FF" : "#14205B"}
            textColor={isDark ? "#0B1020" : "#FFFFFF"}
            borderColor="rgba(255,255,255,0.18)"
            radius={12}
            thickness={1.5}
            duration={4.8}
            trailLength={0.32}
            glow={0.45}
            hover="brighten"
            theme={isDark ? "dark" : "light"}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold"
          >
            <Wallet className="h-4 w-4" />
            Finance &amp; Insights
          </StarBorder>
        }
      />

      <KpiCards totals={data.totals} />

      {budgetStats.totalBudget > 0 && (
        <ContextMeter
          title="Campus Budget Spent by Club"
          limit={budgetStats.totalBudget}
          items={budgetStats.items}
          availableLabel="Unspent"
          formatValue={(v) => formatDzd(String(v))}
          defaultOpen
        />
      )}

      <FadeContent
        effect="fade"
        duration={0.45}
        stagger={0.05}
        trigger="mount"
        className="grid gap-5 md:grid-cols-2 xl:grid-cols-3"
      >
        {data.clubs.map((club) => {
          const color = getClubColor(club.club_name, club.club_color);
          return (
            <div
              key={club.club_id}
              className={`flex flex-col overflow-hidden ${THEME_TOKENS.surfaceInteractive}`}
            >
              <div className="h-2 w-full" style={{ backgroundColor: color }} />
              <div className="flex flex-1 flex-col space-y-5 p-5 sm:p-6">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <div className="rounded-2xl border border-[#E8DFCB] bg-white p-1.5 shadow-[0_6px_16px_rgba(15,27,68,0.05)] dark:border-[#232C4D] dark:bg-[#0B1020]">
                      <ClubLogo
                        name={club.club_name}
                        fallbackColor={color}
                        sizeClass="h-11 w-11 rounded-xl"
                      />
                    </div>
                    <div>
                      <h3 className="font-display text-lg font-bold text-[#0F1B44] dark:text-[#EAF0FF]">
                        {club.club_name}
                      </h3>
                      <span className="text-xs font-medium text-[#535D7C] dark:text-[#98A3C7]">
                        Official ESTIN Club
                      </span>
                    </div>
                  </div>
                  {club.over_budget && (
                    <span className="rounded-md border border-[#D6423A]/30 bg-[#D6423A]/8 px-2 py-0.5 text-[10px] font-bold uppercase text-[#D6423A]">
                      Over budget
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-[#E8DFCB] pt-4 text-xs dark:border-[#232C4D]">
                  <div>
                    <div className="font-display text-xl font-bold tabular-nums" style={{ color }}>
                      {club.events}
                    </div>
                    <div className="mt-0.5 text-[#535D7C] dark:text-[#98A3C7]">Events</div>
                  </div>
                  <div>
                    <div className="font-display text-xl font-bold tabular-nums text-[#0F1B44] dark:text-[#EAF0FF]">
                      {club.participants}
                    </div>
                    <div className="mt-0.5 text-[#535D7C] dark:text-[#98A3C7]">Participants</div>
                  </div>
                  <div>
                    <div className="font-display text-xl font-bold tabular-nums text-[#0F1B44] dark:text-[#EAF0FF]">
                      {club.reservations}
                    </div>
                    <div className="mt-0.5 text-[#535D7C] dark:text-[#98A3C7]">Reservations</div>
                  </div>
                  <div>
                    <div className="font-display text-xl font-bold tabular-nums text-[#0A9B7E] dark:text-[#2DD4B5]">
                      {club.checkins}
                    </div>
                    <div className="mt-0.5 text-[#535D7C] dark:text-[#98A3C7]">Check-ins</div>
                  </div>
                </div>

                {(club.budget_dzd || club.spent_dzd) && (
                  <div className="mt-auto flex items-center justify-between border-t border-dashed border-[#E8DFCB] pt-3.5 text-xs dark:border-[#232C4D]">
                    <span className="inline-flex items-center gap-1.5 text-[#535D7C] dark:text-[#98A3C7]">
                      <Wallet className="h-3.5 w-3.5" />
                      Spent / Budget
                    </span>
                    <span
                      className={`font-semibold tabular-nums ${
                        club.over_budget ? "text-[#D6423A]" : "text-[#0F1B44] dark:text-[#EAF0FF]"
                      }`}
                    >
                      {formatDzd(club.spent_dzd || "0")} / {formatDzd(club.budget_dzd || "0")}
                    </span>
                  </div>
                )}

                <Link
                  to={`/clubs/${club.club_name.toLowerCase()}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0A9B7E] hover:underline dark:text-[#2DD4B5]"
                >
                  Open club profile
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          );
        })}
      </FadeContent>
    </div>
  );
}
