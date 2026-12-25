import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import confetti from "canvas-confetti";
import { toPng } from "html-to-image";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  CloudSun,
  Download,
  Droplets,
  Globe,
  MapPin,
  QrCode,
  Ticket as TicketIcon,
  Wind,
} from "lucide-react";
import { ClubLogo } from "../components/ClubBadge";
import { ContextMeter } from "../components/ContextMeter";
import { EditorialBackdrop } from "../components/EditorialBackdrop";
import { ErrorBanner } from "../components/ErrorBanner";
import { EventPassTicket } from "../components/EventPassTicket";
import { FadeContent } from "../components/FadeContent";
import { PageSkeleton } from "../components/LoadingSkeleton";
import { MiniProgressRing } from "../components/MiniProgressRing";
import { StarBorder } from "../components/StarBorder";
import { EventTypeBadge, OutdoorBadge, SeatsBadge } from "../components/StatusBadge";
import { useToast } from "../components/ToastProvider";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { getEvent, getEventWeather, listMyTickets, reserveTicket } from "../services/eventsApi";
import { soundManager } from "../services/soundManager";
import { getClubContent } from "../content/clubs";
import { getClubColor, THEME_TOKENS } from "../theme/colors";
import type { EventItem, Ticket, WeatherResponse } from "../types/api";

const CATEGORY_METER_COLORS = ["#1F2A7A", "#14B8A0", "#4B6FD6", "#D9A21B", "#E0702F"];

export function EventDetailsPage() {
  const { id } = useParams();
  const eventId = Number(id);
  const { user } = useAuth();
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const { toast } = useToast();
  const navigate = useNavigate();

  const publicQrRef = useRef<HTMLDivElement | null>(null);
  const passRef = useRef<HTMLDivElement | null>(null);

  const [event, setEvent] = useState<EventItem | null>(null);
  const [weather, setWeather] = useState<WeatherResponse | null>(null);
  const [existingTicket, setExistingTicket] = useState<Ticket | null>(null);
  const [justMinted, setJustMinted] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reserveBusyId, setReserveBusyId] = useState<number | null>(null);
  const [reserveError, setReserveError] = useState<string | null>(null);

  const loadEvent = useCallback(async () => {
    if (!Number.isFinite(eventId) || eventId <= 0) {
      setError("Invalid event ID.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const ev = await getEvent(eventId);
      setEvent(ev);

      if (user?.role === "PARTICIPANT") {
        listMyTickets()
          .then((myTickets) => {
            const match = myTickets.find((t) => t.event_id === eventId) || null;
            setExistingTicket(match);
          })
          .catch(() => {});
      } else {
        setExistingTicket(null);
      }

      getEventWeather(eventId)
        .then(setWeather)
        .catch(() =>
          setWeather({
            eligible: ev.is_outdoor,
            available: false,
            cached: false,
            message: "Weather forecast unavailable",
            forecast: null,
          }),
        );
    } catch (err) {
      const message =
        err && typeof err === "object" && "message" in err && typeof err.message === "string"
          ? err.message
          : "Could not load event.";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [eventId, user?.role]);

  useEffect(() => {
    void loadEvent();
  }, [loadEvent]);

  const handleReserve = async (categoryId: number) => {
    if (!user) {
      navigate("/login", { state: { from: `/events/${eventId}` } });
      return;
    }
    if (reserveBusyId !== null) return;
    setReserveError(null);
    setReserveBusyId(categoryId);
    try {
      const createdTicket = await reserveTicket(eventId, categoryId);
      setExistingTicket(createdTicket);
      setJustMinted(true);
      soundManager.playTicketConfirmed();
      toast("Seat reserved! Your QR ticket is ready.", "success");

      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      if (!prefersReduced) {
        void confetti({
          particleCount: 65,
          spread: 62,
          origin: { y: 0.65 },
          colors: ["#1F2A7A", "#14B8A0", "#D9A21B", "#2BA5C9", "#E0702F"],
        });
      }

      window.setTimeout(() => {
        passRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 120);

      getEvent(eventId)
        .then(setEvent)
        .catch(() => {});
    } catch (err) {
      const message =
        err && typeof err === "object" && "message" in err && typeof err.message === "string"
          ? err.message
          : "Could not reserve a ticket right now.";
      setReserveError(message);
      toast(message, "error");
      getEvent(eventId)
        .then(setEvent)
        .catch(() => {});
    } finally {
      setReserveBusyId(null);
    }
  };

  const handleDownloadPosterQr = async () => {
    if (!publicQrRef.current || !event) return;
    try {
      const dataUrl = await toPng(publicQrRef.current, { pixelRatio: 2, cacheBust: true });
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `eventcheck-event-${event.id}-qr.png`;
      a.click();
      toast("Public event QR downloaded as PNG", "success");
    } catch {
      toast("Could not export QR image", "error");
    }
  };

  const seatMeterItems = useMemo(() => {
    if (!event) return [];
    return event.categories.map((cat, idx) => ({
      label: cat.name,
      value: cat.reserved_count,
      color: CATEGORY_METER_COLORS[idx % CATEGORY_METER_COLORS.length],
    }));
  }, [event]);

  if (loading) return <PageSkeleton />;
  if (error || !event) {
    return (
      <div className="space-y-4">
        <Link
          to="/events"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B8F78] hover:underline dark:text-[#2DD4B5]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to events
        </Link>
        <ErrorBanner message={error || "Event not found."} onRetry={loadEvent} />
      </div>
    );
  }

  const clubColor = getClubColor(event.club.name, event.club.color);
  const clubPhoto = getClubContent(event.club.slug)?.gallery?.[0]?.src;
  const publicEventUrl =
    typeof window !== "undefined" ? `${window.location.origin}/events/${event.id}` : "";

  return (
    <div className="space-y-6">
      <Link
        to="/events"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#5D6485] transition hover:text-[#141A45] dark:text-[#98A3C7] dark:hover:text-[#EAF0FF]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to events
      </Link>

      {/* Newly minted or existing pass */}
      {existingTicket && user && (
        <div ref={passRef} className={`overflow-hidden p-5 sm:p-6 ${THEME_TOKENS.surfaceCard}`}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-dashed border-[#E8DFCB] pb-3.5 dark:border-[#232C4D]">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-5 w-5 text-[#0B8F78] dark:text-[#2DD4B5]" />
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#0B8F78] dark:text-[#2DD4B5]">
                  {justMinted ? "Ticket Issued" : "Already Reserved"}
                </span>
                <h2 className="font-display text-lg font-bold text-[#141A45] dark:text-[#EAF0FF]">
                  {justMinted
                    ? "Your EventCheck pass is ready!"
                    : "You hold a ticket for this event"}
                </h2>
              </div>
            </div>
            <Link to="/tickets" className={`px-4 py-2 text-xs ${THEME_TOKENS.primaryButton}`}>
              All My Tickets
            </Link>
          </div>
          <EventPassTicket
            ticket={existingTicket}
            holderName={user.full_name}
            printing={justMinted}
          />
        </div>
      )}

      <FadeContent
        effect="fade"
        duration={0.4}
        trigger="mount"
        className="grid gap-5 sm:gap-6 lg:grid-cols-3"
      >
        <div className="space-y-5 lg:col-span-2">
          {/* Event Header */}
          <div className={`relative overflow-hidden ${THEME_TOKENS.surfaceCard}`}>
            <div className="h-2 w-full" style={{ backgroundColor: clubColor }} />
            <EditorialBackdrop variant="subtle" />
            {clubPhoto && (
              <img
                src={clubPhoto}
                alt=""
                loading="lazy"
                className="relative h-44 w-full object-cover sm:h-56"
              />
            )}
            <div className="relative z-10 p-4 sm:p-8">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  to={`/clubs/${event.club.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#E8DFCB] bg-white/95 px-3 py-1 text-xs font-semibold text-[#0F1B44] shadow-sm transition hover:bg-[#F5EEE0] dark:border-[#232C4D] dark:bg-[#0B1020] dark:text-[#EAF0FF]"
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: clubColor }}
                    aria-hidden="true"
                  />
                  {event.club.name}
                </Link>
                <EventTypeBadge type={event.event_type} />
                {event.is_outdoor && <OutdoorBadge />}
                {event.open_to_external && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-[#E8DFCB] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#0F1B44] dark:border-[#232C4D] dark:bg-[#0B1020] dark:text-[#EAF0FF]">
                    <Globe className="h-3 w-3 text-[#0A9B7E] dark:text-[#2DD4B5]" />
                    External open
                  </span>
                )}
                <span className="inline-flex items-center gap-1 rounded-md border border-[#0A9B7E]/30 bg-[#0A9B7E]/8 px-2 py-0.5 text-[11px] font-semibold text-[#0A9B7E] dark:border-[#2DD4B5]/25 dark:text-[#2DD4B5]">
                  Free
                </span>
              </div>

              <div className="mt-5 flex items-start gap-4">
                <div className="shrink-0 rounded-2xl border border-[#E8DFCB] bg-white p-1.5 shadow-[0_8px_20px_rgba(15,27,68,0.06)] dark:border-[#232C4D] dark:bg-[#0B1020]">
                  <ClubLogo
                    name={event.club.name}
                    fallbackColor={clubColor}
                    sizeClass="h-12 w-12 rounded-xl"
                  />
                </div>
                <div className="min-w-0">
                  <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F1B44] sm:text-3xl dark:text-[#EAF0FF]">
                    {event.title}
                  </h1>
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#535D7C] sm:text-[15px] dark:text-[#98A3C7]">
                    {event.description || "Free student event organized at ESTIN."}
                  </p>
                </div>
              </div>

              <div className="mt-6 grid gap-5 border-t border-[#E8DFCB] pt-5 sm:grid-cols-2 dark:border-[#232C4D]">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E8DFCB] bg-white text-[#14205B] shadow-sm dark:border-[#232C4D] dark:bg-[#0B1020] dark:text-[#8FA2FF]">
                    <CalendarDays className="h-4 w-4" />
                  </div>
                  <div className="text-xs">
                    <div className="font-semibold text-[#0F1B44] dark:text-[#EAF0FF]">
                      Date &amp; time
                    </div>
                    <div className="mt-0.5 text-[#535D7C] tabular-nums dark:text-[#98A3C7]">
                      {new Date(event.starts_at).toLocaleString()}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E8DFCB] bg-white text-[#0A9B7E] shadow-sm dark:border-[#232C4D] dark:bg-[#0B1020] dark:text-[#2DD4B5]">
                    <MapPin className="h-4 w-4" />
                  </div>
                  <div className="text-xs">
                    <div className="font-semibold text-[#0F1B44] dark:text-[#EAF0FF]">Venue</div>
                    <div className="mt-0.5 text-[#535D7C] dark:text-[#98A3C7]">{event.venue}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Seat capacity ContextMeter */}
          {event.total_quota > 0 && (
            <ContextMeter
              title="Seat Capacity"
              limit={event.total_quota}
              items={seatMeterItems}
              unit="seats"
              availableLabel="Available"
              defaultOpen
            />
          )}

          {/* Ticket categories */}
          <div className={`p-6 ${THEME_TOKENS.surfaceCard}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-[#141A45] dark:text-[#EAF0FF]">
                Reserve your seat (1 per student)
              </h2>
              <SeatsBadge remaining={event.total_remaining} total={event.total_quota} />
            </div>

            {reserveError && (
              <div className="mt-4">
                <ErrorBanner message={reserveError} />
              </div>
            )}

            {event.categories.length === 0 ? (
              <p className="mt-4 text-sm text-[#5D6485] dark:text-[#98A3C7]">
                No ticket categories have been published yet.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-[#E8DFCB] dark:divide-[#232C4D]">
                {event.categories.map((cat) => {
                  const isFull = cat.remaining <= 0;
                  const canReserve = !user || user.role === "PARTICIPANT";
                  const alreadyHasPass = Boolean(existingTicket);

                  return (
                    <div
                      key={cat.id}
                      className="flex flex-wrap items-center justify-between gap-4 py-4"
                    >
                      <div className="flex items-center gap-4">
                        <MiniProgressRing
                          value={cat.reserved_count}
                          max={cat.quota}
                          color={clubColor}
                        />
                        <div>
                          <div className="text-sm font-bold text-[#141A45] dark:text-[#EAF0FF]">
                            {cat.name}
                          </div>
                          <div className="text-xs text-[#5D6485] tabular-nums dark:text-[#98A3C7]">
                            {cat.reserved_count} / {cat.quota} reserved · {cat.remaining} remaining
                          </div>
                        </div>
                      </div>

                      {alreadyHasPass ? (
                        <span className="inline-flex items-center gap-1 rounded-md border border-[#0B8F78]/25 bg-[#14B8A0]/10 px-3 py-1.5 text-xs font-semibold text-[#0B8F78] dark:border-[#2DD4B5]/25 dark:text-[#2DD4B5]">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {existingTicket?.category_id === cat.id
                            ? "Your ticket"
                            : "1 ticket per event"}
                        </span>
                      ) : canReserve ? (
                        <StarBorder
                          as="button"
                          type="button"
                          disabled={isFull || reserveBusyId !== null}
                          onClick={() => void handleReserve(cat.id)}
                          color={clubColor}
                          trailColor="#0A9B7E"
                          backgroundColor={isDark ? "#8FA2FF" : "#14205B"}
                          textColor={isDark ? "#0B1020" : "#FFFFFF"}
                          borderColor="rgba(255,255,255,0.18)"
                          radius={12}
                          thickness={1.5}
                          duration={4.6}
                          trailLength={0.32}
                          glow={0.42}
                          hover="brighten"
                          theme={isDark ? "light" : "dark"}
                          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-55"
                        >
                          <TicketIcon className="h-3.5 w-3.5" />
                          {reserveBusyId === cat.id
                            ? "Reserving..."
                            : isFull
                              ? "Event is full"
                              : user
                                ? "Reserve free seat"
                                : "Sign in to reserve"}
                        </StarBorder>
                      ) : (
                        <span className="rounded-full border border-[#E8DFCB] bg-white px-3 py-1.5 text-xs font-medium text-[#535D7C] dark:border-[#232C4D] dark:bg-[#0B1020] dark:text-[#98A3C7]">
                          Participant accounts only
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right sidebar: Weather + Public Event QR */}
        <div className="space-y-5">
          <div className={`p-5 ${THEME_TOKENS.surfaceCard}`}>
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#14B8A0]/12 text-[#0B8F78] dark:bg-[#2DD4B5]/15 dark:text-[#2DD4B5]">
                <CloudSun className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display text-sm font-bold text-[#141A45] dark:text-[#EAF0FF]">
                  Weather Forecast
                </h3>
                <p className="text-xs text-[#5D6485] dark:text-[#98A3C7]">
                  Outdoor events within 7 days
                </p>
              </div>
            </div>

            {!weather ? (
              <div className="ec-skeleton mt-4 h-24 rounded-xl" />
            ) : weather.available && weather.forecast ? (
              <div className="mt-4 space-y-3 border-t border-[#E8DFCB] pt-4 dark:border-[#232C4D]">
                <div>
                  <div className="text-xs font-medium text-[#535D7C] dark:text-[#98A3C7]">
                    {weather.forecast.date} {weather.cached ? "· Cached" : ""}
                  </div>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="font-display text-3xl font-bold tabular-nums text-[#0F1B44] dark:text-[#EAF0FF]">
                      {Math.round(weather.forecast.temperature_max_c)}°C
                    </span>
                    <span className="text-sm text-[#535D7C] tabular-nums dark:text-[#98A3C7]">
                      / {Math.round(weather.forecast.temperature_min_c)}°C
                    </span>
                  </div>
                  <div className="mt-1 text-sm font-semibold text-[#0A9B7E] dark:text-[#2DD4B5]">
                    {weather.forecast.condition}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 border-t border-[#E8DFCB] pt-3 text-xs text-[#0F1B44] dark:border-[#232C4D] dark:text-[#EAF0FF]">
                  <div className="flex items-center gap-2">
                    <Droplets className="h-4 w-4 text-[#0A9B7E] dark:text-[#2DD4B5]" />
                    <span className="tabular-nums">
                      {weather.forecast.precipitation_probability_pct ?? "—"}% rain
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Wind className="h-4 w-4 text-[#14205B] dark:text-[#8FA2FF]" />
                    <span className="tabular-nums">
                      {weather.forecast.wind_speed_max_kmh !== null
                        ? `${weather.forecast.wind_speed_max_kmh} km/h`
                        : "—"}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-4 border-t border-[#E8DFCB] pt-4 text-sm text-[#535D7C] dark:border-[#232C4D] dark:text-[#98A3C7]">
                {weather.message || "Weather forecast unavailable"}
              </div>
            )}
          </div>

          <div className={`p-5 ${THEME_TOKENS.surfaceCard}`}>
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1F2A7A]/10 text-[#1F2A7A] dark:bg-[#8FA2FF]/15 dark:text-[#8FA2FF]">
                <QrCode className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display text-sm font-bold text-[#141A45] dark:text-[#EAF0FF]">
                  Public Event QR
                </h3>
                <p className="text-xs text-[#5D6485] dark:text-[#98A3C7]">
                  Share on posters &amp; social stories
                </p>
              </div>
            </div>

            <div
              ref={publicQrRef}
              className="mt-4 flex flex-col items-center rounded-lg border border-[#E8DFCB] bg-white p-4 text-center"
            >
              <QRCodeSVG
                value={publicEventUrl}
                size={136}
                level="M"
                fgColor="#141A45"
                includeMargin={false}
              />
              <div className="mt-2.5 text-xs font-bold text-[#141A45]">{event.title}</div>
              <div className="text-[10px] font-semibold text-[#5D6485]">
                {event.club.name} · EventCheck for ESTIN
              </div>
            </div>

            {user?.role === "ORGANIZER" && user.club_id === event.club_id && (
              <button
                type="button"
                onClick={() => void handleDownloadPosterQr()}
                className={`mt-3 w-full py-2 text-xs ${THEME_TOKENS.secondaryButton}`}
              >
                <Download className="h-3.5 w-3.5" />
                Download Poster QR (PNG)
              </button>
            )}
          </div>
        </div>
      </FadeContent>
    </div>
  );
}
