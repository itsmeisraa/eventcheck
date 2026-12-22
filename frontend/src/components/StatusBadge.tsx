import { CheckCircle2, Clock, CloudSun, XCircle } from "lucide-react";
import type { EventType, TicketStatus } from "../types/api";

export function TicketStatusBadge({ status }: { status: TicketStatus }) {
  if (status === "USED") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
        <Clock className="h-3.5 w-3.5" />
        Used
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
      <CheckCircle2 className="h-3.5 w-3.5" />
      Valid
    </span>
  );
}

export function SeatsBadge({ remaining }: { remaining: number }) {
  if (remaining <= 0) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
        <XCircle className="h-3.5 w-3.5" />
        Full
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
      {remaining} left
    </span>
  );
}

export function EventTypeBadge({ type }: { type: EventType }) {
  const styles: Record<EventType, string> = {
    HACKATHON: "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300",
    CTF: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
    DATATHON: "bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300",
    TRIP: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
    HIKE: "bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
    OTHER: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  };
  return (
    <span
      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide ${styles[type]}`}
    >
      {type}
    </span>
  );
}

export function OutdoorBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">
      <CloudSun className="h-3 w-3" />
      Outdoor
    </span>
  );
}
