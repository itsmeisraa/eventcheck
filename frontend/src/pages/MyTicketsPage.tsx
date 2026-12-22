import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Building2, CalendarDays, Clock, GraduationCap, RefreshCw, Ticket as TicketIcon } from "lucide-react";
import { EmptyTicketsIllustration } from "../components/EmptyStateIllustration";
import { ErrorBanner } from "../components/ErrorBanner";
import { EventPassTicket } from "../components/EventPassTicket";
import { Lanyard } from "../components/Lanyard";
import { PageSkeleton } from "../components/LoadingSkeleton";
import { PaperCrumple } from "../components/PaperCrumple";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { listMyTickets } from "../services/eventsApi";
import { ESTIN_LOGO, getClubColor, THEME_TOKENS } from "../theme/colors";
import type { Ticket } from "../types/api";
import { renderPassBackDataUrl, renderPassFrontDataUrl } from "../utils/passArt";

function useCountdown(targetIso: string | null) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!targetIso) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [targetIso]);

  if (!targetIso) return null;
  const diff = new Date(targetIso).getTime() - now;
  if (diff <= 0) return { label: "Happening now or started", done: true };
  const days = Math.floor(diff / (24 * 60 * 60 * 1000));
  const hours = Math.floor((diff % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
  const mins = Math.floor((diff % (60 * 60 * 1000)) / (60 * 1000));
  const secs = Math.floor((diff % (60 * 1000)) / 1000);
  return {
    done: false,
    label:
      days > 0
        ? `${days}d ${String(hours).padStart(2, "0")}h ${String(mins).padStart(2, "0")}m`
        : `${String(hours).padStart(2, "0")}h ${String(mins).padStart(2, "0")}m ${String(secs).padStart(2, "0")}s`,
  };
}

export function MyTicketsPage() {
  const { user } = useAuth();
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [passMode, setPassMode] = useState<"flat" | "lanyard" | "paper">("flat");
  const [activeTicketId, setActiveTicketId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listMyTickets();
      setTickets(data);
    } catch (err) {
      const message =
        err && typeof err === "object" && "message" in err && typeof err.message === "string"
          ? err.message
          : "Could not load your tickets. Please retry.";
      setError(message);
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

  const nextUpcoming = useMemo(() => {
    const now = Date.now();
    return (
      sortedTickets.find(
        (t) => t.status === "VALID" && new Date(t.event_starts_at).getTime() > now - 3600000,
      ) || null
    );
  }, [sortedTickets]);

  const activeTicket = useMemo(() => {
    if (!sortedTickets.length) return null;
    return sortedTickets.find((t) => t.id === activeTicketId) || sortedTickets[0];
  }, [sortedTickets, activeTicketId]);

  const activeFrontUrl = useMemo(() => {
    if (!activeTicket || typeof document === "undefined") return "";
    return renderPassFrontDataUrl({
      clubName: activeTicket.club_name,
      clubColor: getClubColor(activeTicket.club_name, activeTicket.club_color),
      eventTitle: activeTicket.event_title,
      holderName: user?.full_name || "ESTIN Student",
      categoryName: activeTicket.category_name,
      dateLabel: new Date(activeTicket.event_starts_at).toLocaleDateString([], {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
      venue: activeTicket.event_venue,
      code: `EC-${String(activeTicket.id).padStart(4, "0")}`,
      statusLabel: activeTicket.status === "USED" ? "CHECKED IN" : "VALID PASS",
      dark: isDark,
    });
  }, [activeTicket, user?.full_name, isDark]);

  const activeBackUrl = useMemo(() => {
    if (!activeTicket || typeof document === "undefined") return "";
    return renderPassBackDataUrl(
      activeTicket.club_name,
      getClubColor(activeTicket.club_name, activeTicket.club_color),
    );
  }, [activeTicket]);

  const countdown = useCountdown(nextUpcoming?.event_starts_at || null);
  const validCount = sortedTickets.filter((t) => t.status === "VALID").length;
  const usedCount = sortedTickets.filter((t) => t.status === "USED").length;

  if (loading) return <PageSkeleton />;
  if (error) return <ErrorBanner message={error} onRetry={load} />;

  const isEstin = user?.is_estin !== false;
  const institution = user?.institution || (isEstin ? "ESTIN Amizour" : "Visiting Student");

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Student-ID-styled profile header */}
      <div className={`overflow-hidden ${THEME_TOKENS.surfaceCard}`}>
        <div className="flex h-2 w-full">
          <div className="flex-1 bg-[#14205B]" />
          <div className="w-24 bg-[#0A9B7E]" />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-[#E8DFCB] bg-[#FBF6EC] shadow-sm dark:border-[#232C4D] dark:bg-[#0B1020]">
              {isEstin ? (
                <img src={ESTIN_LOGO} alt="ESTIN" className="h-9 w-9 object-contain" />
              ) : (
                <Building2 className="h-6 w-6 text-[#D98A0B]" />
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-xl font-bold text-[#0F1B44] dark:text-[#EAF0FF]">
                  {user?.full_name || "Student"}
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#E8DFCB] bg-[#FBF6EC] px-2.5 py-0.5 text-[11px] font-semibold text-[#0F1B44] dark:border-[#232C4D] dark:bg-[#0B1020] dark:text-[#EAF0FF]">
                  {isEstin ? (
                    <GraduationCap className="h-3 w-3 text-[#0A9B7E] dark:text-[#2DD4B5]" />
                  ) : (
                    <Building2 className="h-3 w-3 text-[#D98A0B]" />
                  )}
                  {institution}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-[#535D7C] dark:text-[#98A3C7]">{user?.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-4 text-center">
            <div>
              <div className="font-display text-xl font-bold tabular-nums text-[#0B8F78] dark:text-[#2DD4B5]">
                {validCount}
              </div>
              <div className="text-[11px] font-medium text-[#5D6485] dark:text-[#98A3C7]">
                Valid
              </div>
            </div>
            <div className="h-8 w-px bg-[#E8DFCB] dark:bg-[#232C4D]" />
            <div>
              <div className="font-display text-xl font-bold tabular-nums text-[#141A45] dark:text-[#EAF0FF]">
                {usedCount}
              </div>
              <div className="text-[11px] font-medium text-[#5D6485] dark:text-[#98A3C7]">
                Checked in
              </div>
            </div>
          </div>
        </div>

        {/* Countdown bar to next upcoming event */}
        {nextUpcoming && countdown && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-[#E8DFCB] bg-[#FBF5E9] px-5 py-3 text-xs sm:px-6 dark:border-[#232C4D] dark:bg-[#0B1020]">
            <div className="flex items-center gap-2 font-medium text-[#5D6485] dark:text-[#98A3C7]">
              <Clock className="h-3.5 w-3.5 text-[#0B8F78] dark:text-[#2DD4B5]" />
              <span>
                Next event:{" "}
                <strong className="text-[#141A45] dark:text-[#EAF0FF]">
                  {nextUpcoming.event_title}
                </strong>
              </span>
            </div>
            <span className="font-mono text-xs font-bold tabular-nums text-[#1F2A7A] dark:text-[#8FA2FF]">
              {countdown.label}
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#141A45] dark:text-[#EAF0FF]">
          <TicketIcon className="h-4 w-4 text-[#0B8F78] dark:text-[#2DD4B5]" />
          <span>Your passes ({sortedTickets.length})</span>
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
          <h3 className="mt-4 font-display text-lg font-bold text-[#141A45] dark:text-[#EAF0FF]">
            No tickets yet
          </h3>
          <p className="mx-auto mt-1 max-w-sm text-sm text-[#5D6485] dark:text-[#98A3C7]">
            Browse ESTIN club events and reserve your free seat. One ticket per student per event.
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
        <div className="space-y-6">
          {/* Interactive pass display mode toggle */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-lg border border-[#E8DFCB] bg-[#FFFFFF] p-0.5 dark:border-[#232C4D] dark:bg-[#131A33]">
              {(
                [
                  { key: "flat", label: "Flat Pass" },
                  { key: "lanyard", label: "3D Badge" },
                  { key: "paper", label: "Paper Sheet" },
                ] as const
              ).map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setPassMode(m.key)}
                  aria-pressed={passMode === m.key}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                    passMode === m.key
                      ? "bg-[#1F2A7A] text-white dark:bg-[#8FA2FF] dark:text-[#0B1020]"
                      : "text-[#5D6485] hover:text-[#141A45] dark:text-[#98A3C7] dark:hover:text-[#EAF0FF]"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {passMode !== "flat" && sortedTickets.length > 1 && (
              <select
                value={activeTicket?.id ?? ""}
                onChange={(e) => setActiveTicketId(Number(e.target.value))}
                aria-label="Choose pass to preview"
                className={`${THEME_TOKENS.inputBase} px-3 py-1.5 text-xs sm:w-64`}
              >
                {sortedTickets.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.event_title} ({t.club_name})
                  </option>
                ))}
              </select>
            )}
          </div>

          {passMode === "lanyard" && activeTicket && activeFrontUrl && (
            <div className={`${THEME_TOKENS.surfaceCard} overflow-hidden p-4`}>
              <div className="h-[440px] w-full">
                <Lanyard
                  frontImage={activeFrontUrl}
                  backImage={activeBackUrl}
                  strapColor={getClubColor(activeTicket.club_name, activeTicket.club_color)}
                  cardColor={isDark ? "#131A33" : "#FFFFFF"}
                  finish="glossy"
                  size={0.62}
                  strapLength={0.36}
                  interactive
                  intro
                />
              </div>
              <p className="mt-1 text-center text-xs text-[#5D6485] dark:text-[#98A3C7]">
                Drag or throw your {activeTicket.club_name} badge — click to flip it over.
              </p>
            </div>
          )}

          {passMode === "paper" && activeTicket && activeFrontUrl && (
            <div className={`${THEME_TOKENS.surfaceCard} overflow-hidden p-4`}>
              <PaperCrumple
                src={activeFrontUrl}
                backSrc={activeBackUrl}
                alt={`${activeTicket.event_title} printable pass`}
                width={260}
                height={360}
                sceneHeight={420}
                imageFit="contain"
                releaseBehavior="restore"
                crumpleAmount={0.82}
                foldCount={6}
                foldSharpness={0.62}
                wrinkleDepth={0.7}
                paperColor={isDark ? "#232C4D" : "#F4F0E8"}
                draggable
                returnToOrigin
              />
              <p className="mt-1 text-center text-xs text-[#5D6485] dark:text-[#98A3C7]">
                Hold to crumple your printable ticket preview, release to smooth it flat.
              </p>
            </div>
          )}

          {passMode === "flat" &&
            sortedTickets.map((ticket) => (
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
