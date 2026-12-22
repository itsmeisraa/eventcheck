import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, RefreshCw } from "lucide-react";
import { EmptyTicketsIllustration } from "../components/EmptyStateIllustration";
import { ErrorBanner } from "../components/ErrorBanner";
import { EventPassTicket } from "../components/EventPassTicket";
import { PageSkeleton } from "../components/LoadingSkeleton";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../services/apiClient";
import { listMyTickets } from "../services/eventsApi";
import { THEME_TOKENS } from "../theme/colors";
import type { Ticket } from "../types/api";

export function MyTicketsPage() {
  const { user } = useAuth();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listMyTickets();
      setTickets(data);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Could not load your event passes. Please retry.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const sortedTickets = useMemo(() => {
    return [...tickets].sort((a, b) => {
      if (a.status !== b.status) return a.status === "VALID" ? -1 : 1;
      return new Date(a.event_starts_at).getTime() - new Date(b.event_starts_at).getTime();
    });
  }, [tickets]);

  const validCount = sortedTickets.filter((t) => t.status === "VALID").length;

  if (loading) return <PageSkeleton />;
  if (error) return <ErrorBanner message={error} onRetry={load} />;

  return (
    <div className="mx-auto max-w-3xl space-y-6 animate-fade-up">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            My Event Passes
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {sortedTickets.length === 0
              ? "Reserve a free pass from any upcoming event."
              : `${validCount} valid ${validCount === 1 ? "pass" : "passes"} ready for check-in · show the QR code at the entrance.`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void load()}
            className={`px-3.5 py-2 text-xs ${THEME_TOKENS.secondaryButton}`}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
          <Link to="/events" className={`px-4 py-2 text-xs ${THEME_TOKENS.primaryButton}`}>
            <CalendarDays className="h-3.5 w-3.5" />
            Browse events
          </Link>
        </div>
      </div>

      {sortedTickets.length === 0 ? (
        <div className={`${THEME_TOKENS.surfaceCard} px-6 py-12 text-center`}>
          <EmptyTicketsIllustration />
          <h3 className="font-display mt-4 text-lg font-bold text-slate-900 dark:text-white">
            No passes yet
          </h3>
          <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
            Browse upcoming ESTIN club events and reserve your free spot. Each student can hold one
            pass per event.
          </p>
          <Link
            to="/events"
            className={`mt-5 px-5 py-2.5 text-sm ${THEME_TOKENS.primaryButton}`}
          >
            <CalendarDays className="h-4 w-4" />
            Explore events
          </Link>
        </div>
      ) : (
        <div className="space-y-7">
          {sortedTickets.map((ticket) => (
            <EventPassTicket
              key={ticket.id}
              ticket={ticket}
              holderName={user?.full_name || "Student"}
            />
          ))}
        </div>
      )}
    </div>
  );
}
