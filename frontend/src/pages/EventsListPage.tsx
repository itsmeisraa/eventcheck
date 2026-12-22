import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarDays, Search, X } from "lucide-react";
import { EmptyEventsIllustration } from "../components/EmptyStateIllustration";
import { ErrorBanner } from "../components/ErrorBanner";
import { EventCard } from "../components/EventCard";
import { PageSkeleton } from "../components/LoadingSkeleton";
import { ApiError } from "../services/apiClient";
import { listClubs, listEvents } from "../services/eventsApi";
import { THEME_TOKENS } from "../theme/colors";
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

export function EventsListPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [clubs, setClubs] = useState<Club[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<EventType | "ALL">("ALL");
  const [clubFilter, setClubFilter] = useState<number | "ALL">("ALL");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [eventsData, clubsData] = await Promise.all([listEvents(), listClubs()]);
      setEvents(eventsData);
      setClubs(clubsData);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Could not load ESTIN events. Please retry.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const hasActiveFilters = query.trim() !== "" || typeFilter !== "ALL" || clubFilter !== "ALL";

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

  const resetFilters = () => {
    setQuery("");
    setTypeFilter("ALL");
    setClubFilter("ALL");
  };

  if (loading) return <PageSkeleton />;
  if (error) return <ErrorBanner message={error} onRetry={load} />;

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Upcoming Events
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {events.length} {events.length === 1 ? "event" : "events"} across ESTIN student clubs —
            free entry with a reservation pass.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:bg-[#111C33] dark:text-slate-300">
          <CalendarDays className="h-3.5 w-3.5 text-[#1D4ED8] dark:text-blue-400" />
          Showing {filtered.length} of {events.length}
        </span>
      </div>

      <div
        className={`flex flex-col gap-3 p-4 sm:flex-row sm:items-center ${THEME_TOKENS.surfaceCard}`}
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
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

      {filtered.length === 0 ? (
        <div className={`${THEME_TOKENS.surfaceCard} px-6 py-12 text-center`}>
          <EmptyEventsIllustration />
          <h3 className="font-display mt-4 text-lg font-bold text-slate-900 dark:text-white">
            {events.length === 0 ? "No events published yet" : "No events match your filters"}
          </h3>
          <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
            {events.length === 0
              ? "Organizers will publish their club's upcoming events here soon."
              : "Try a different search term or clear the filters to see all upcoming events."}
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
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      )}
    </div>
  );
}
