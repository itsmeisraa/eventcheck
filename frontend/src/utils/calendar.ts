/** Format an ISO timestamp into a client-side .ics calendar file and trigger download. */
export function downloadEventIcs(params: {
  title: string;
  description?: string;
  venue: string;
  startsAt: string;
  endsAt?: string | null;
}) {
  const start = new Date(params.startsAt);
  const end = params.endsAt
    ? new Date(params.endsAt)
    : new Date(start.getTime() + 2 * 60 * 60 * 1000);

  const fmt = (d: Date) =>
    d
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}Z$/, "Z");

  const escapeText = (s: string) =>
    s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");

  const uid = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}@estin.dz`;
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//ESTIN//EventTracker//EN",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(start)}`,
    `DTEND:${fmt(end)}`,
    `SUMMARY:${escapeText(params.title)}`,
    `LOCATION:${escapeText(params.venue)}`,
    `DESCRIPTION:${escapeText(params.description || "Free ESTIN campus event pass")}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  const blob = new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${params.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/** Format server used_at timestamp cleanly as HH:MM. */
export function formatServerHHMM(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
}

/** Compute a friendly countdown string to event start. */
export function getCountdownLabel(startsAt: string): string {
  const diffMs = new Date(startsAt).getTime() - Date.now();
  if (diffMs <= 0) return "Started";
  const totalMins = Math.floor(diffMs / 60000);
  const days = Math.floor(totalMins / (60 * 24));
  const hours = Math.floor((totalMins % (60 * 24)) / 60);
  const mins = totalMins % 60;
  if (days > 0) return `In ${days}d ${hours}h`;
  if (hours > 0) return `In ${hours}h ${mins}m`;
  return `In ${mins}m`;
}
