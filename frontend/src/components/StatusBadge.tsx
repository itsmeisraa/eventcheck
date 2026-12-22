import { AlertTriangle, CheckCircle2, Clock, CloudSun, Globe, XCircle } from "lucide-react";
import type { EventType, TicketStatus } from "../types/api";

export function TicketStatusBadge({ status }: { status: TicketStatus }) {
  if (status === "USED") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-[#E8DFCB] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#535D7C] dark:border-[#232C4D] dark:bg-[#0B1020] dark:text-[#98A3C7]">
        <Clock className="h-3 w-3" />
        Checked in
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-[#0A9B7E]/30 bg-[#0A9B7E]/8 px-2 py-0.5 text-[11px] font-semibold text-[#0A9B7E] dark:border-[#2DD4B5]/30 dark:bg-[#2DD4B5]/10 dark:text-[#2DD4B5]">
      <CheckCircle2 className="h-3 w-3" />
      Valid
    </span>
  );
}

export function SeatsBadge({ remaining, total }: { remaining: number; total?: number }) {
  if (remaining <= 0) {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-[#D6423A]/30 bg-[#D6423A]/8 px-2 py-0.5 text-[11px] font-semibold text-[#D6423A]">
        <XCircle className="h-3 w-3" />
        Full
      </span>
    );
  }
  const low = total && total > 0 ? remaining / total < 0.2 : remaining <= 10;
  if (low) {
    return (
      <span className="inline-flex items-center gap-1 rounded-md border border-[#D98A0B]/35 bg-[#D98A0B]/8 px-2 py-0.5 text-[11px] font-semibold text-[#B46E05] dark:text-[#F5B041]">
        <AlertTriangle className="h-3 w-3" />
        {remaining} left
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-[#0A9B7E]/30 bg-[#0A9B7E]/8 px-2 py-0.5 text-[11px] font-semibold text-[#0A9B7E] dark:border-[#2DD4B5]/25 dark:bg-[#2DD4B5]/10 dark:text-[#2DD4B5]">
      <CheckCircle2 className="h-3 w-3" />
      {remaining} left
    </span>
  );
}

export function EventTypeBadge({ type }: { type: EventType }) {
  const labels: Record<EventType, string> = {
    HACKATHON: "Hackathon",
    CTF: "CTF",
    DATATHON: "Datathon",
    TRIP: "Trip",
    HIKE: "Hike",
    OTHER: "Other",
  };
  return (
    <span className="inline-flex items-center rounded-md border border-[#E8DFCB] bg-[#FBF6EC] px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[#0F1B44] dark:border-[#232C4D] dark:bg-[#0B1020] dark:text-[#EAF0FF]">
      {labels[type]}
    </span>
  );
}

export function OutdoorBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-[#E8DFCB] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#535D7C] dark:border-[#232C4D] dark:bg-[#131A33] dark:text-[#98A3C7]">
      <CloudSun className="h-3 w-3 text-[#0A9B7E] dark:text-[#2DD4B5]" />
      Outdoor
    </span>
  );
}

export function ExternalBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-[#D98A0B]/35 bg-[#D98A0B]/8 px-2 py-0.5 text-[11px] font-semibold text-[#B46E05] dark:text-[#F5B041]">
      <Globe className="h-3 w-3" />
      External
    </span>
  );
}
