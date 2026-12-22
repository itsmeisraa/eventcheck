import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { AlertTriangle, ArrowLeft, Plus, RefreshCw, Save, Wallet } from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  PolarAngleAxis,
  RadialBar,
  RadialBarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AttendanceHeatmap } from "../components/charts/AttendanceHeatmap";
import { KpiCards } from "../components/charts/KpiCards";
import { ClubLogo } from "../components/ClubBadge";
import { ContextMeter } from "../components/ContextMeter";
import { EditorialPageHero } from "../components/EditorialPageHero";
import { ErrorBanner } from "../components/ErrorBanner";
import { PageSkeleton } from "../components/LoadingSkeleton";
import { useToast } from "../components/ToastProvider";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { USE_MOCK } from "../services/api";
import { getAdminDashboard, getClubDashboard, getEventDashboard } from "../services/dashboardApi";
import { createEventExpense, updateEventBudget } from "../services/eventsApi";
import {
  CHART_SERIES_COLORS,
  formatDzd,
  getClubColor,
  parseDzdToInt,
  THEME_TOKENS,
  toChartNumber,
} from "../theme/colors";
import type { AdminDashboard, ClubDashboard, EventDashboard } from "../types/api";

const EXPENSE_CATEGORIES = [
  "Logistics",
  "Catering",
  "Equipment",
  "Communication",
  "Prizes",
  "Transport",
];

function extractErr(err: unknown, fallback: string): string {
  if (err && typeof err === "object" && "message" in err && typeof err.message === "string") {
    return err.message;
  }
  return fallback;
}

export function DashboardPage() {
  const { user } = useAuth();
  const { theme } = useTheme();
  const isDark = theme === "dark";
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
    try {
      if (eventId) {
        setEventData(await getEventDashboard(eventId));
        setAdminData(null);
        setClubData(null);
      } else if (isAdmin) {
        setAdminData(await getAdminDashboard());
        setClubData(null);
        setEventData(null);
      } else {
        setClubData(await getClubDashboard());
        setAdminData(null);
        setEventData(null);
      }
    } catch (err) {
      setError(extractErr(err, "Could not load Finance & Insights data."));
    } finally {
      setLoading(false);
    }
  }, [eventId, isAdmin]);

  useEffect(() => {
    void load();
  }, [load]);

  const axisStroke = isDark ? "#98A3C7" : "#5D6485";
  const gridStroke = isDark ? "#232C4D" : "#E8DFCB";
  const tooltipStyle = {
    backgroundColor: isDark ? "#131A33" : "#FFFFFF",
    border: `1px solid ${isDark ? "#232C4D" : "#E8DFCB"}`,
    borderRadius: "8px",
    fontSize: "12px",
    color: isDark ? "#EAF0FF" : "#141A45",
  };

  if (loading) return <PageSkeleton />;
  if (!eventData && !adminData && !clubData) {
    return (
      <ErrorBanner message={error || "No dashboard data available."} onRetry={() => void load()} />
    );
  }

  const activeTotals = eventData?.totals ?? adminData?.totals ?? clubData?.totals;

  return (
    <div className="space-y-6">
      <EditorialPageHero
        accentColor={isAdmin ? "#14205B" : "#0A9B7E"}
        eyebrow={
          eventData
            ? "Event budget breakdown"
            : isAdmin
              ? "Admin · All clubs (read-only)"
              : `${clubData?.club_name || "Club"} · Finance & Insights`
        }
        title={
          eventData
            ? eventData.title
            : isAdmin
              ? "Finance & Insights"
              : `${clubData?.club_name || "Club"} Treasury`
        }
        description="Track budgets, recorded expenses in integer DZD, and door check-in attendance analytics across ESTIN events."
        icon={
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#0A9B7E]/10 text-[#0A9B7E] dark:bg-[#2DD4B5]/15 dark:text-[#2DD4B5]">
            <Wallet className="h-6 w-6" />
          </div>
        }
        stats={
          activeTotals
            ? [
                {
                  label: "Total spent",
                  value: formatDzd(activeTotals.total_spent_dzd ?? "0"),
                  accent: true,
                },
                {
                  label: "Budgeted",
                  value: formatDzd(activeTotals.total_budget_dzd ?? "0"),
                },
                { label: "Check-ins", value: activeTotals.checkins },
              ]
            : undefined
        }
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            {eventData && (
              <button
                type="button"
                onClick={() => setSearchParams({})}
                className={`px-4 py-2 text-xs ${THEME_TOKENS.primaryButton}`}
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                All events
              </button>
            )}
            <button
              type="button"
              onClick={() => void load()}
              className={`px-4 py-2 text-xs ${THEME_TOKENS.secondaryButton}`}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>
          </div>
        }
      />

      {error && <ErrorBanner message={error} onRetry={() => void load()} />}

      {eventData ? (
        <EventFinanceView
          data={eventData}
          canEdit={!isAdmin && USE_MOCK}
          onUpdated={() => void load()}
          tooltipStyle={tooltipStyle}
        />
      ) : adminData ? (
        <OverviewCharts
          totals={adminData.totals}
          spendByCategory={adminData.spend_by_category || []}
          monthlySpend={adminData.monthly_spend || []}
          eventsRows={(adminData.events_finance || []).map((e) => ({
            event_id: e.event_id,
            title: e.title,
            club_name: e.club_name,
            budget_dzd: e.budget_dzd,
            spent_dzd: e.spent_dzd,
            over_budget: e.over_budget,
            reservations: e.reservations,
            checkins: e.checkins,
            remaining_quota: e.remaining_quota,
            starts_at: e.starts_at,
            venue: e.venue,
          }))}
          clubRows={adminData.clubs}
          heatmapCells={adminData.heatmap || []}
          isAdmin
          onSelectEvent={(id) => setSearchParams({ event: String(id) })}
          axisStroke={axisStroke}
          gridStroke={gridStroke}
          tooltipStyle={tooltipStyle}
        />
      ) : clubData ? (
        <OverviewCharts
          totals={clubData.totals}
          spendByCategory={clubData.spend_by_category || []}
          monthlySpend={clubData.monthly_spend || []}
          eventsRows={clubData.events}
          clubRows={[]}
          heatmapCells={clubData.heatmap || []}
          isAdmin={false}
          onSelectEvent={(id) => setSearchParams({ event: String(id) })}
          axisStroke={axisStroke}
          gridStroke={gridStroke}
          tooltipStyle={tooltipStyle}
        />
      ) : null}
    </div>
  );
}

function OverviewCharts({
  totals,
  spendByCategory,
  monthlySpend,
  eventsRows,
  clubRows,
  heatmapCells,
  isAdmin,
  onSelectEvent,
  axisStroke,
  gridStroke,
  tooltipStyle,
}: {
  totals: AdminDashboard["totals"];
  spendByCategory: NonNullable<AdminDashboard["spend_by_category"]>;
  monthlySpend: NonNullable<AdminDashboard["monthly_spend"]>;
  eventsRows: Array<{
    event_id: number;
    title: string;
    club_name?: string;
    starts_at: string;
    venue: string;
    reservations: number;
    checkins: number;
    remaining_quota: number;
    budget_dzd?: string;
    spent_dzd?: string;
    over_budget?: boolean;
  }>;
  clubRows: AdminDashboard["clubs"];
  heatmapCells: NonNullable<AdminDashboard["heatmap"]>;
  isAdmin: boolean;
  onSelectEvent: (id: number) => void;
  axisStroke: string;
  gridStroke: string;
  tooltipStyle: Record<string, string>;
}) {
  const budgetInt = parseDzdToInt(totals.total_budget_dzd || "0");
  const spentInt = parseDzdToInt(totals.total_spent_dzd || "0");
  const pctUsed = budgetInt > 0n ? Number((spentInt * 100n) / budgetInt) : 0;

  const meterItems = useMemo(
    () =>
      spendByCategory.map((row, idx) => ({
        label: row.category,
        value: toChartNumber(row.amount_dzd),
        color: CHART_SERIES_COLORS[idx % CHART_SERIES_COLORS.length],
      })),
    [spendByCategory],
  );

  const donutData = meterItems.map((i) => ({ name: i.label, value: i.value, color: i.color }));

  const areaData = useMemo(
    () =>
      monthlySpend.map((m) => ({
        month: m.month,
        spent: toChartNumber(m.spent_dzd),
        budget: toChartNumber(m.budget_dzd),
      })),
    [monthlySpend],
  );

  const stackedEventsData = useMemo(
    () =>
      eventsRows.map((ev) => ({
        name: ev.title.length > 16 ? `${ev.title.slice(0, 15)}…` : ev.title,
        Spent: toChartNumber(ev.spent_dzd || "0"),
        Budget: toChartNumber(ev.budget_dzd || "0"),
      })),
    [eventsRows],
  );

  const clubComparisonData = useMemo(
    () =>
      clubRows.map((c) => ({
        name: c.club_name,
        Budget: toChartNumber(c.budget_dzd || "0"),
        Spent: toChartNumber(c.spent_dzd || "0"),
      })),
    [clubRows],
  );

  const radialData = [
    {
      name: "Budget used",
      value: Math.min(pctUsed, 100),
      fill: pctUsed > 100 ? "#D6423A" : pctUsed > 85 ? "#D98A0B" : "#14B8A0",
    },
  ];

  return (
    <div className="space-y-6">
      {/* 4 KPI Cards */}
      <KpiCards totals={totals} mode="finance" />

      {/* Budget vs Expenses ContextMeter */}
      {budgetInt > 0n && (
        <ContextMeter
          title="Budget Utilization"
          limit={toChartNumber(totals.total_budget_dzd || "0")}
          items={meterItems}
          unit="DZD"
          availableLabel="Remaining"
          formatValue={(n) => formatDzd(String(Math.round(n)))}
          defaultOpen
        />
      )}

      {/* Row 1: Donut + Radial Gauge */}
      <div className="grid gap-5 lg:grid-cols-3">
        <div className={`${THEME_TOKENS.surfaceCard} p-5 sm:p-6 lg:col-span-2`}>
          <h3 className="font-display text-base font-bold text-[#141A45] dark:text-[#EAF0FF]">
            Spend by Category (DZD)
          </h3>
          <p className="text-xs text-[#5D6485] dark:text-[#98A3C7]">
            Breakdown of recorded club expenses
          </p>
          {donutData.length === 0 ? (
            <p className="mt-8 text-sm text-[#5D6485] dark:text-[#98A3C7]">No expenses yet.</p>
          ) : (
            <div className="mt-4 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={donutData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={88}
                    paddingAngle={2}
                  >
                    {donutData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(v: number) => formatDzd(String(Math.round(v)))}
                    contentStyle={tooltipStyle}
                  />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className={`${THEME_TOKENS.surfaceCard} flex flex-col justify-between p-5 sm:p-6`}>
          <div>
            <h3 className="font-display text-base font-bold text-[#141A45] dark:text-[#EAF0FF]">
              % Budget Used
            </h3>
            <p className="text-xs text-[#5D6485] dark:text-[#98A3C7]">
              Overall allocation consumed
            </p>
          </div>
          <div className="relative h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadialBarChart
                cx="50%"
                cy="54%"
                innerRadius="64%"
                outerRadius="92%"
                startAngle={210}
                endAngle={-30}
                data={radialData}
              >
                <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
                <RadialBar background dataKey="value" cornerRadius={8} />
              </RadialBarChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pt-3">
              <span
                className={`font-display text-3xl font-bold tabular-nums ${
                  pctUsed > 100 ? "text-[#D6423A]" : "text-[#141A45] dark:text-[#EAF0FF]"
                }`}
              >
                {pctUsed}%
              </span>
              {pctUsed > 100 && (
                <span className="mt-1 inline-flex items-center gap-1 rounded bg-[#D6423A]/10 px-2 py-0.5 text-[10px] font-bold text-[#D6423A]">
                  <AlertTriangle className="h-3 w-3" />
                  Over budget
                </span>
              )}
            </div>
          </div>
          <p className="text-center text-xs text-[#5D6485] tabular-nums dark:text-[#98A3C7]">
            {formatDzd(totals.total_spent_dzd || "0")} / {formatDzd(totals.total_budget_dzd || "0")}
          </p>
        </div>
      </div>

      {/* Row 2: Monthly Spend Area + Admin Club Comparison Grouped Bar */}
      <div className={`grid gap-5 ${isAdmin ? "lg:grid-cols-2" : "grid-cols-1"}`}>
        <div className={`${THEME_TOKENS.surfaceCard} p-5 sm:p-6`}>
          <h3 className="font-display text-base font-bold text-[#141A45] dark:text-[#EAF0FF]">
            Monthly Spend Trend
          </h3>
          <p className="text-xs text-[#5D6485] dark:text-[#98A3C7]">
            Cumulative expenses recorded per month (DZD)
          </p>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={areaData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                <XAxis dataKey="month" stroke={axisStroke} fontSize={11} />
                <YAxis stroke={axisStroke} fontSize={11} />
                <Tooltip
                  formatter={(v: number) => formatDzd(String(Math.round(v)))}
                  contentStyle={tooltipStyle}
                />
                <Area
                  type="monotone"
                  dataKey="spent"
                  name="Spent"
                  stroke="#14B8A0"
                  fill="#14B8A0"
                  fillOpacity={0.18}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {isAdmin && clubComparisonData.length > 0 && (
          <div className={`${THEME_TOKENS.surfaceCard} p-5 sm:p-6`}>
            <h3 className="font-display text-base font-bold text-[#141A45] dark:text-[#EAF0FF]">
              Club vs Club Spend (Admin Only)
            </h3>
            <p className="text-xs text-[#5D6485] dark:text-[#98A3C7]">
              Allocated budget compared to actual spending
            </p>
            <div className="mt-4 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={clubComparisonData}
                  margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                  <XAxis dataKey="name" stroke={axisStroke} fontSize={11} />
                  <YAxis stroke={axisStroke} fontSize={11} />
                  <Tooltip
                    formatter={(v: number) => formatDzd(String(Math.round(v)))}
                    contentStyle={tooltipStyle}
                  />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                  <Bar dataKey="Budget" fill="#1F2A7A" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Spent" fill="#14B8A0" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>

      {/* Stacked bar: Budget vs Spent per Event */}
      <div className={`${THEME_TOKENS.surfaceCard} p-5 sm:p-6`}>
        <h3 className="font-display text-base font-bold text-[#141A45] dark:text-[#EAF0FF]">
          Budget vs Spent per Event
        </h3>
        <p className="text-xs text-[#5D6485] dark:text-[#98A3C7]">
          Click any row in the table below to inspect expenses or edit budget
        </p>
        <div className="mt-4 h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stackedEventsData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
              <XAxis dataKey="name" stroke={axisStroke} fontSize={11} />
              <YAxis stroke={axisStroke} fontSize={11} />
              <Tooltip
                formatter={(v: number) => formatDzd(String(Math.round(v)))}
                contentStyle={tooltipStyle}
              />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              <Bar dataKey="Budget" stackId="a" fill="#4B6FD6" radius={[0, 0, 0, 0]} />
              <Bar dataKey="Spent" stackId="b" fill="#E0702F" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Events finance table */}
      <div className={`${THEME_TOKENS.surfaceCard} p-5 sm:p-6`}>
        <h3 className="font-display text-base font-bold text-[#141A45] dark:text-[#EAF0FF]">
          Event Breakdown
        </h3>
        <p className="text-xs text-[#5D6485] dark:text-[#98A3C7]">
          Select an event to inspect line-item expenses
          {isAdmin ? " (read-only)" : " and update budget"}
        </p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E8DFCB] text-xs text-[#5D6485] dark:border-[#232C4D] dark:text-[#98A3C7]">
              <tr>
                <th className="py-3 pr-4 font-semibold">Event</th>
                {isAdmin && <th className="py-3 pr-4 font-semibold">Club</th>}
                <th className="py-3 pr-4 font-semibold">Attendees</th>
                <th className="py-3 pr-4 font-semibold">Budget</th>
                <th className="py-3 pr-4 font-semibold">Spent</th>
                <th className="py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8DFCB] dark:divide-[#232C4D]">
              {eventsRows.map((ev) => (
                <tr
                  key={ev.event_id}
                  onClick={() => onSelectEvent(ev.event_id)}
                  className="cursor-pointer transition hover:bg-[#FBF5E9] dark:hover:bg-[#0B1020]"
                >
                  <td className="py-3 pr-4">
                    <div className="font-semibold text-[#141A45] dark:text-[#EAF0FF]">
                      {ev.title}
                    </div>
                    <div className="text-xs text-[#5D6485] dark:text-[#98A3C7]">
                      {new Date(ev.starts_at).toLocaleDateString()} · {ev.venue}
                    </div>
                  </td>
                  {isAdmin && (
                    <td className="py-3 pr-4 text-xs text-[#5D6485] dark:text-[#98A3C7]">
                      <div className="flex items-center gap-2">
                        <ClubLogo
                          name={ev.club_name || ""}
                          fallbackColor={getClubColor(ev.club_name || "")}
                          sizeClass="h-5 w-5 rounded"
                        />
                        {ev.club_name}
                      </div>
                    </td>
                  )}
                  <td className="py-3 pr-4 text-xs font-semibold tabular-nums">
                    {ev.checkins}/{ev.reservations}
                  </td>
                  <td className="py-3 pr-4 text-xs font-medium tabular-nums">
                    {formatDzd(ev.budget_dzd || "0")}
                  </td>
                  <td
                    className={`py-3 pr-4 text-xs font-semibold tabular-nums ${
                      ev.over_budget ? "text-[#D6423A]" : "text-[#141A45] dark:text-[#EAF0FF]"
                    }`}
                  >
                    {formatDzd(ev.spent_dzd || "0")}
                  </td>
                  <td className="py-3">
                    {ev.over_budget ? (
                      <span className="inline-flex items-center gap-1 rounded-md border border-[#D6423A]/30 bg-[#D6423A]/10 px-2 py-0.5 text-[11px] font-bold text-[#D6423A]">
                        <AlertTriangle className="h-3 w-3" />
                        Overspending
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-md border border-[#0B8F78]/25 bg-[#14B8A0]/10 px-2 py-0.5 text-[11px] font-semibold text-[#0B8F78] dark:text-[#2DD4B5]">
                        On track
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Attendance Heatmap by event type */}
      <AttendanceHeatmap cells={heatmapCells} events={eventsRows} />
    </div>
  );
}

function EventFinanceView({
  data,
  canEdit,
  onUpdated,
  tooltipStyle,
}: {
  data: EventDashboard;
  canEdit: boolean;
  onUpdated: () => void;
  tooltipStyle: Record<string, string>;
}) {
  const { toast } = useToast();
  const [budgetInput, setBudgetInput] = useState(data.budget_dzd || "0");
  const [savingBudget, setSavingBudget] = useState(false);

  const [expCat, setExpCat] = useState("Catering");
  const [expLabel, setExpLabel] = useState("");
  const [expAmount, setExpAmount] = useState("");
  const [addingExp, setAddingExp] = useState(false);

  useEffect(() => {
    setBudgetInput(data.budget_dzd || "0");
  }, [data.budget_dzd]);

  const handleSaveBudget = async (e: FormEvent) => {
    e.preventDefault();
    const clean = budgetInput.replace(/[^0-9]/g, "");
    if (!clean) return;
    setSavingBudget(true);
    try {
      await updateEventBudget(data.event_id, clean);
      toast("Event budget updated", "success");
      onUpdated();
    } catch (err) {
      toast(extractErr(err, "Could not update budget"), "error");
    } finally {
      setSavingBudget(false);
    }
  };

  const handleAddExpense = async (e: FormEvent) => {
    e.preventDefault();
    const clean = expAmount.replace(/[^0-9]/g, "");
    if (!expLabel.trim() || !clean || clean === "0") return;
    setAddingExp(true);
    try {
      await createEventExpense(data.event_id, {
        category: expCat,
        label: expLabel.trim(),
        amount_dzd: clean,
      });
      setExpLabel("");
      setExpAmount("");
      toast("Expense recorded", "success");
      onUpdated();
    } catch (err) {
      toast(extractErr(err, "Could not add expense"), "error");
    } finally {
      setAddingExp(false);
    }
  };

  const meterItems = (data.spend_by_category || []).map((row, idx) => ({
    label: row.category,
    value: toChartNumber(row.amount_dzd),
    color: CHART_SERIES_COLORS[idx % CHART_SERIES_COLORS.length],
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-2xl font-bold text-[#141A45] dark:text-[#EAF0FF]">
          {data.title}
        </h2>
        {data.over_budget && (
          <span className="inline-flex items-center gap-1.5 rounded-md border border-[#D6423A]/30 bg-[#D6423A]/10 px-3 py-1 text-xs font-bold text-[#D6423A]">
            <AlertTriangle className="h-3.5 w-3.5" />
            Overspending alert
          </span>
        )}
      </div>

      <KpiCards
        totals={{
          ...data.totals,
          total_budget_dzd: data.budget_dzd,
          total_spent_dzd: data.spent_dzd,
        }}
        mode="finance"
      />

      <ContextMeter
        title="Event Budget vs Expenses"
        limit={toChartNumber(data.budget_dzd || "0")}
        items={meterItems}
        unit="DZD"
        availableLabel="Remaining"
        formatValue={(n) => formatDzd(String(Math.round(n)))}
        defaultOpen
      />

      {canEdit && (
        <div className="grid gap-5 lg:grid-cols-2">
          <form onSubmit={handleSaveBudget} className={`${THEME_TOKENS.surfaceCard} space-y-3 p-5`}>
            <h3 className="font-display text-sm font-bold text-[#141A45] dark:text-[#EAF0FF]">
              Update Event Budget (DZD)
            </h3>
            <div className="flex gap-2">
              <input
                type="text"
                inputMode="numeric"
                value={budgetInput}
                onChange={(e) => setBudgetInput(e.target.value.replace(/[^0-9]/g, ""))}
                className={`${THEME_TOKENS.inputBase} px-3.5 py-2`}
                placeholder="80000"
              />
              <button
                type="submit"
                disabled={savingBudget}
                className={`px-4 py-2 text-xs ${THEME_TOKENS.primaryButton}`}
              >
                <Save className="h-3.5 w-3.5" />
                {savingBudget ? "Saving..." : "Save"}
              </button>
            </div>
          </form>

          <form onSubmit={handleAddExpense} className={`${THEME_TOKENS.surfaceCard} space-y-3 p-5`}>
            <h3 className="font-display text-sm font-bold text-[#141A45] dark:text-[#EAF0FF]">
              Record Expense (DZD)
            </h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <select
                value={expCat}
                onChange={(e) => setExpCat(e.target.value)}
                className={`${THEME_TOKENS.inputBase} px-3 py-2 text-xs`}
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={expLabel}
                onChange={(e) => setExpLabel(e.target.value)}
                placeholder="Description"
                className={`${THEME_TOKENS.inputBase} px-3 py-2 text-xs`}
              />
              <input
                type="text"
                inputMode="numeric"
                required
                value={expAmount}
                onChange={(e) => setExpAmount(e.target.value.replace(/[^0-9]/g, ""))}
                placeholder="Amount DZD"
                className={`${THEME_TOKENS.inputBase} px-3 py-2 text-xs`}
              />
            </div>
            <button
              type="submit"
              disabled={addingExp}
              className={`px-4 py-2 text-xs ${THEME_TOKENS.primaryButton}`}
            >
              <Plus className="h-3.5 w-3.5" />
              {addingExp ? "Adding..." : "Add expense"}
            </button>
          </form>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        <div className={`${THEME_TOKENS.surfaceCard} p-5`}>
          <h3 className="font-display text-base font-bold text-[#141A45] dark:text-[#EAF0FF]">
            Expense Categories
          </h3>
          {meterItems.length === 0 ? (
            <p className="mt-4 text-sm text-[#5D6485] dark:text-[#98A3C7]">
              No expenses recorded for this event yet.
            </p>
          ) : (
            <div className="mt-3 h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={meterItems.map((i) => ({
                      name: i.label,
                      value: i.value,
                      color: i.color,
                    }))}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={78}
                  >
                    {meterItems.map((entry) => (
                      <Cell key={entry.label} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(v: number) => formatDzd(String(Math.round(v)))}
                    contentStyle={tooltipStyle}
                  />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className={`${THEME_TOKENS.surfaceCard} p-5`}>
          <h3 className="font-display text-base font-bold text-[#141A45] dark:text-[#EAF0FF]">
            Line-Item Expenses ({(data.expenses || []).length})
          </h3>
          {(data.expenses || []).length === 0 ? (
            <p className="mt-4 text-sm text-[#5D6485] dark:text-[#98A3C7]">
              No expense entries yet.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-[#E8DFCB] dark:divide-[#232C4D]">
              {(data.expenses || []).map((ex) => (
                <li key={ex.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                  <div>
                    <p className="font-semibold text-[#141A45] dark:text-[#EAF0FF]">{ex.label}</p>
                    <p className="text-[#5D6485] dark:text-[#98A3C7]">
                      {ex.category} · {new Date(ex.recorded_at).toLocaleDateString()}
                    </p>
                  </div>
                  <span className="font-mono font-bold tabular-nums text-[#141A45] dark:text-[#EAF0FF]">
                    {formatDzd(ex.amount_dzd)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
