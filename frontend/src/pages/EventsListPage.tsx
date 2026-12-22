import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Calendar as CalendarIcon,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  MapPin,
  Search,
  X,
} from "lucide-react";
import { EmptyEventsIllustration } from "../components/EmptyStateIllustration";
import { ErrorBanner } from "../components/ErrorBanner";
import { EventCard } from "../components/EventCard";
import { PageSkeleton } from "../components/LoadingSkeleton";
import { OptionWheel } from "../components/OptionWheel";
import { SeatsBadge } from "../components/StatusBadge";
import { useTheme } from "../context/ThemeContext";
import { listClubs, listEvents } from "../services/eventsApi";
import { getClubColor, THEME_TOKENS } from "../theme/colors";
import type { Club, EventItem, EventType } from "../types/api";

const EVENT_TYPE_OPTIONS: { value: EventType | "ALL"; label: string }[] = [
  { value: "ALL", label: "All types" },
  { value: "HACKATHON", label: "Hackathon" },
  { value: "CTF", label: "CTF" },
  { value: "DATATHON", label: "Datathon" },
  { value: "TRIP", label: "Trip" },
  { value: "HIKE", label: "Hike" },
  { value: "OTHER", label: "Other" },
];

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function toDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function EventsListPage() {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const [searchParams] = useSearchParams();
  const initialClub = searchParams.get("club");
  const initialType = searchParams.get("type") as EventType | null;

  const [events, setEvents] = useState<EventItem[]>([]);
  const [clubs, setClubs] = useState<Club[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [view, setView] = useState<"grid" | "calendar">("grid");
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<EventType | "ALL">(initialType || "ALL");
  const [clubFilter, setClubFilter] = useState<number | "ALL">(
    initialClub && Number.isFinite(Number(initialClub)) ? Number(initialClub) : "ALL",
  );
  const [calendarMonth, setCalendarMonth] = useState<Date>(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [eventsData, clubsData] = await Promise.all([listEvents(), listClubs()]);
      setEvents(eventsData);
      setClubs(clubsData);
    } catch (err) {
      const message =
        err && typeof err === "object" && "message" in err && typeof err.message === "string"
          ? err.message
          : "Could not load ESTIN events. Please retry.";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const hasActiveFilters = query.trim() !== "" || typeFilter !== "ALL" || clubFilter !== "ALL";

  const typeWheelOptions = useMemo(() => {
    return EVENT_TYPE_OPTIONS.map((opt) => {
      const count =
        opt.value === "ALL"
          ? events.length
          : events.filter((ev) => ev.event_type === opt.value).length;
      return {
        value: opt.value,
        label: opt.label,
        meta: `${count}`,
      };
    });
  }, [events]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return events.filter((ev) => {
      if (typeFilter !== "ALL" && ev.event_type !== typeFilter) return false;
      if (clubFilter !== "ALL" && ev.club_id !== clubFilter) return false;
      if (q) {
        const haystack = `${ev.title} ${ev.description} ${ev.venue} ${ev.club.name}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [events, query, typeFilter, clubFilter]);

  const eventsByDay = useMemo(() => {
    const map = new Map<string, EventItem[]>();
    for (const ev of filtered) {
      const key = toDateKey(new Date(ev.starts_at));
      const existing = map.get(key) || [];
      existing.push(ev);
      map.set(key, existing);
    }
    return map;
  }, [filtered]);

  const calendarDays = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstOfMonth = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    // Monday = 0 ... Sunday = 6
    const startOffset = (firstOfMonth.getDay() + 6) % 7;
    const cells: Array<{ date: Date | null; key: string }> = [];
    for (let i = 0; i < startOffset; i += 1) {
      cells.push({ date: null, key: `pad-start-${i}` });
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      const dt = new Date(year, month, d);
      cells.push({ date: dt, key: toDateKey(dt) });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ date: null, key: `pad-end-${cells.length}` });
    }
    return cells;
  }, [calendarMonth]);

  const resetFilters = () => {
    setQuery("");
    setTypeFilter("ALL");
    setClubFilter("ALL");
  };

  if (loading) return <PageSkeleton />;
  if (error) return <ErrorBanner message={error} onRetry={load} />;

  const monthLabel = calendarMonth.toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });
  const todayKey = toDateKey(new Date());

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#0A9B7E] dark:text-[#2DD4B5]">
            Free campus schedule
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#0F1B44] sm:text-3xl dark:text-[#EAF0FF]">
            Campus Events
          </h2>
          <p className="mt-1 text-sm text-[#535D7C] dark:text-[#98A3C7]">
            {events.length} {events.length === 1 ? "event" : "events"} across ByteCraft, Nexus,
            SOAI, LDC, and ORIGO. Free entry with your QR pass.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="hidden items-center gap-1.5 rounded-md border border-[#E8DFCB] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#5D6485] sm:inline-flex dark:border-[#232C4D] dark:bg-[#131A33] dark:text-[#98A3C7]">
            <CalendarDays className="h-3.5 w-3.5 text-[#0B8F78] dark:text-[#2DD4B5]" />
            Showing {filtered.length} of {events.length}
          </span>

          {/* Grid vs Calendar toggle */}
          <div className="inline-flex rounded-lg border border-[#E8DFCB] bg-[#FFFFFF] p-0.5 dark:border-[#232C4D] dark:bg-[#131A33]">
            <button
              type="button"
              onClick={() => setView("grid")}
              aria-pressed={view === "grid"}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                view === "grid"
                  ? "bg-[#1F2A7A] text-white dark:bg-[#8FA2FF] dark:text-[#0B1020]"
                  : "text-[#5D6485] hover:text-[#141A45] dark:text-[#98A3C7] dark:hover:text-[#EAF0FF]"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Grid
            </button>
            <button
              type="button"
              onClick={() => setView("calendar")}
              aria-pressed={view === "calendar"}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                view === "calendar"
                  ? "bg-[#1F2A7A] text-white dark:bg-[#8FA2FF] dark:text-[#0B1020]"
                  : "text-[#5D6485] hover:text-[#141A45] dark:text-[#98A3C7] dark:hover:text-[#EAF0FF]"
              }`}
            >
              <CalendarIcon className="h-3.5 w-3.5" />
              Calendar
            </button>
          </div>
        </div>
      </div>

      {/* Filters bar */}
      <div
        className={`flex flex-col gap-3 p-4 sm:flex-row sm:items-center ${THEME_TOKENS.surfaceCard}`}
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5D6485] dark:text-[#98A3C7]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by title, venue or club..."
            aria-label="Search events"
            className={`${THEME_TOKENS.inputBase} py-2.5 pl-10 pr-4`}
          />
        </div>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as EventType | "ALL")}
          aria-label="Filter by event type"
          className={`${THEME_TOKENS.inputBase} px-3.5 py-2.5 sm:w-44`}
        >
          {EVENT_TYPE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <select
          value={clubFilter === "ALL" ? "ALL" : String(clubFilter)}
          onChange={(e) =>
            setClubFilter(e.target.value === "ALL" ? "ALL" : Number(e.target.value))
          }
          aria-label="Filter by club"
          className={`${THEME_TOKENS.inputBase} px-3.5 py-2.5 sm:w-48`}
        >
          <option value="ALL">All clubs</option>
          {clubs.map((club) => (
            <option key={club.id} value={club.id}>
              {club.name}
            </option>
          ))}
        </select>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className={`px-3.5 py-2.5 text-xs ${THEME_TOKENS.secondaryButton}`}
          >
            <X className="h-3.5 w-3.5" />
            Reset
          </button>
        )}
      </div>

      {/* Interactive curved category wheel */}
      <div className={`grid gap-4 p-4 sm:grid-cols-[240px_1fr] sm:items-center ${THEME_TOKENS.surfaceCard}`}>
        <div className="space-y-1">
          <p className="font-display text-sm font-bold text-[#141A45] dark:text-[#EAF0FF]">
            Spin to filter
          </p>
          <p className="text-xs leading-relaxed text-[#5D6485] dark:text-[#98A3C7]">
            Scroll, drag, or press arrow keys on the wheel to browse campus events by category.
          </p>
        </div>
        <div className="max-w-sm">
          <OptionWheel
            label="Event category filter wheel"
            options={typeWheelOptions}
            value={typeFilter}
            onChange={(nextVal) => setTypeFilter(nextVal as EventType | "ALL")}
            accentColor={isDark ? "#2DD4B5" : "#14B8A0"}
            textColor={isDark ? "#EAF0FF" : "#141A45"}
            mutedColor={isDark ? "#98A3C7" : "#5D6485"}
            itemHeight={38}
            visibleCount={3}
            radius={115}
            style={{ "--ow-fade": isDark ? "#131A33" : "#FFFFFF" } as React.CSSProperties}
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className={`${THEME_TOKENS.surfaceCard} px-6 py-12 text-center`}>
          <EmptyEventsIllustration />
          <h3 className="mt-4 font-display text-lg font-bold text-[#141A45] dark:text-[#EAF0FF]">
            {events.length === 0 ? "No events published yet" : "No events match your filters"}
          </h3>
          <p className="mx-auto mt-1 max-w-sm text-sm text-[#5D6485] dark:text-[#98A3C7]">
            {events.length === 0
              ? "Organizers will publish their club's upcoming events here soon."
              : "Try a different search term or clear the filters to see all events."}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className={`mt-5 px-5 py-2.5 text-sm ${THEME_TOKENS.primaryButton}`}
            >
              Clear filters
            </button>
          )}
        </div>
      ) : view === "grid" ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      ) : (
        <div className="space-y-5">
          {/* Monthly calendar grid */}
          <div className={`overflow-hidden ${THEME_TOKENS.surfaceCard}`}>
            <div className="flex items-center justify-between border-b border-[#E8DFCB] px-4 py-3 sm:px-5 dark:border-[#232C4D]">
              <h3 className="font-display text-base font-bold text-[#141A45] dark:text-[#EAF0FF]">
                {monthLabel}
              </h3>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Previous month"
                  onClick={() =>
                    setCalendarMonth(
                      (prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1),
                    )
                  }
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#E8DFCB] bg-[#FBF5E9] text-[#141A45] transition hover:border-[#1F2A7A]/40 dark:border-[#232C4D] dark:bg-[#0B1020] dark:text-[#EAF0FF]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const now = new Date();
                    setCalendarMonth(new Date(now.getFullYear(), now.getMonth(), 1));
                  }}
                  className="rounded-md border border-[#E8DFCB] bg-[#FBF5E9] px-2.5 py-1.5 text-xs font-semibold text-[#141A45] transition hover:border-[#1F2A7A]/40 dark:border-[#232C4D] dark:bg-[#0B1020] dark:text-[#EAF0FF]"
                >
                  Today
                </button>
                <button
                  type="button"
                  aria-label="Next month"
                  onClick={() =>
                    setCalendarMonth(
                      (prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1),
                    )
                  }
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#E8DFCB] bg-[#FBF5E9] text-[#141A45] transition hover:border-[#1F2A7A]/40 dark:border-[#232C4D] dark:bg-[#0B1020] dark:text-[#EAF0FF]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 border-b border-[#E8DFCB] bg-[#FBF5E9] dark:border-[#232C4D] dark:bg-[#0B1020]">
              {WEEKDAYS.map((day) => (
                <div
                  key={day}
                  className="px-2 py-2 text-center text-[11px] font-semibold uppercase tracking-wider text-[#5D6485] dark:text-[#98A3C7]"
                >
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 divide-x divide-y divide-[#E8DFCB] dark:divide-[#232C4D]">
              {calendarDays.map((cell) => {
                if (!cell.date) {
                  return (
                    <div
                      key={cell.key}
                      className="min-h-[78px] bg-[#FBF5E9]/45 sm:min-h-[104px] dark:bg-[#0B1020]/50"
                    />
                  );
                }
                const dayEvents = eventsByDay.get(cell.key) || [];
                const isToday = cell.key === todayKey;
                return (
                  <div
                    key={cell.key}
                    className={`min-h-[78px] p-1.5 sm:min-h-[104px] sm:p-2 ${
                      isToday ? "bg-[#14B8A0]/8 dark:bg-[#2DD4B5]/8" : ""
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`inline-flex h-6 w-6 items-center justify-center rounded-md text-xs font-semibold tabular-nums ${
                          isToday
                            ? "bg-[#14B8A0] text-[#0B1020] dark:bg-[#2DD4B5]"
                            : "text-[#141A45] dark:text-[#EAF0FF]"
                        }`}
                      >
                        {cell.date.getDate()}
                      </span>
                    </div>
                    <div className="mt-1 space-y-1">
                      {dayEvents.map((ev) => {
                        const c = getClubColor(ev.club.name, ev.club.color);
                        return (
                          <Link
                            key={ev.id}
                            to={`/events/${ev.id}`}
                            className="block truncate rounded border-l-2 bg-[#FBF5E9] px-1.5 py-0.5 text-[10px] font-semibold text-[#141A45] transition hover:opacity-80 sm:text-[11px] dark:bg-[#0B1020] dark:text-[#EAF0FF]"
                            style={{ borderLeftColor: c }}
                            title={`${ev.title} (${ev.club.name})`}
                          >
                            {ev.title}
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Chronological agenda underneath */}
          <div className={`p-4 sm:p-5 ${THEME_TOKENS.surfaceCard}`}>
            <h3 className="font-display text-sm font-bold text-[#141A45] dark:text-[#EAF0FF]">
              Full Schedule ({filtered.length})
            </h3>
            <div className="mt-3 divide-y divide-[#E8DFCB] dark:divide-[#232C4D]">
              {[...filtered]
                .sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime())
                .map((ev) => {
                  const c = getClubColor(ev.club.name, ev.club.color);
                  return (
                    <Link
                      key={ev.id}
                      to={`/events/${ev.id}`}
                      className="flex flex-wrap items-center justify-between gap-3 py-3 transition hover:bg-[#FBF5E9]/60 dark:hover:bg-[#0B1020]/60"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className="h-9 w-1 shrink-0 rounded-full"
                          style={{ backgroundColor: c }}
                        />
                        <div className="min-w-0">
                          <div className="truncate font-display text-sm font-bold text-[#141A45] dark:text-[#EAF0FF]">
                            {ev.title}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[#5D6485] dark:text-[#98A3C7]">
                            <span>{ev.club.name}</span>
                            <span>{new Date(ev.starts_at).toLocaleString()}</span>
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3 w-3" />
                              {ev.venue}
                            </span>
                          </div>
                        </div>
                      </div>
                      <SeatsBadge remaining={ev.total_remaining} total={ev.total_quota} />
                    </Link>
                  );
                })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
