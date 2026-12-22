import { useCallback, useEffect, useRef, useState } from "react";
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
  MapPin,
  QrCode,
  Ticket as TicketIcon,
  Wind,
} from "lucide-react";
import { ClubLogo } from "../components/ClubBadge";
import { ErrorBanner } from "../components/ErrorBanner";
import { EventPassTicket } from "../components/EventPassTicket";
import { PageSkeleton } from "../components/LoadingSkeleton";
import { MiniProgressRing } from "../components/MiniProgressRing";
import { EventTypeBadge, OutdoorBadge, SeatsBadge } from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../services/apiClient";
import { getEvent, getEventWeather, listMyTickets, reserveTicket } from "../services/eventsApi";
import { soundManager } from "../services/soundManager";
import { getClubColor, THEME_TOKENS } from "../theme/colors";
import type { EventItem, Ticket, WeatherResponse } from "../types/api";

export function EventDetailsPage() {
  const { id } = useParams();
  const eventId = Number(id);
  const { user } = useAuth();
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

      // Check if signed-in participant already holds a ticket for this event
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

      // Non-blocking Open-Meteo forecast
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
      setError(err instanceof ApiError ? err.message : "Could not load event.");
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

      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      if (!prefersReduced) {
        void confetti({
          particleCount: 70,
          spread: 65,
          origin: { y: 0.65 },
        });
      }

      window.setTimeout(() => {
        passRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 120);

      // Refresh event seat counts in background
      getEvent(eventId)
        .then(setEvent)
        .catch(() => {});
    } catch (err) {
      setReserveError(
        err instanceof ApiError ? err.message : "Could not reserve a ticket right now.",
      );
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
      a.download = `event-${event.id}-poster-qr.png`;
      a.click();
    } catch {
      // ignore
    }
  };

  if (loading) return <PageSkeleton />;
  if (error || !event) {
    return (
      <div className="space-y-4">
        <Link
          to="/events"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] dark:text-blue-400"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to events
        </Link>
        <ErrorBanner message={error || "Event not found."} onRetry={loadEvent} />
      </div>
    );
  }

  const clubColor = getClubColor(event.club.name, event.club.color);
  const publicEventUrl =
    typeof window !== "undefined" ? `${window.location.origin}/events/${event.id}` : "";

  return (
    <div className="space-y-6 animate-fade-up">
      <Link
        to="/events"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 transition hover:text-[#1D4ED8] dark:text-slate-400 dark:hover:text-blue-400"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to events
      </Link>

      {/* Existing or Newly Minted Event Pass */}
      {existingTicket && user && (
        <div ref={passRef} className={`overflow-hidden p-6 ${THEME_TOKENS.surfaceCard}`}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-slate-200 pb-3 dark:border-slate-700">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  {justMinted ? "Pass Issued" : "Already Reserved"}
                </span>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  {justMinted ? "Your event pass is ready!" : "You hold a pass for this event"}
                </h2>
              </div>
            </div>
            <Link to="/tickets" className={`px-4 py-2 text-xs ${THEME_TOKENS.primaryButton}`}>
              All My Passes
            </Link>
          </div>
          <EventPassTicket
            ticket={existingTicket}
            holderName={user.full_name}
            printing={justMinted}
          />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <div className={`overflow-hidden ${THEME_TOKENS.surfaceCard}`}>
            <div className="h-2 w-full" style={{ backgroundColor: clubColor }} />
            <div className="p-6">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  to={`/clubs/${event.club.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold text-white transition hover:brightness-110"
                  style={{ backgroundColor: clubColor }}
                >
                  <ClubLogo
                    name={event.club.name}
                    fallbackColor={clubColor}
                    sizeClass="h-4 w-4 rounded-full"
                  />
                  {event.club.name}
                </Link>
                <EventTypeBadge type={event.event_type} />
                {event.is_outdoor && <OutdoorBadge />}
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                  Free Entry
                </span>
              </div>

              <h1 className="font-display mt-4 text-2xl font-bold text-slate-900 dark:text-white">
                {event.title}
              </h1>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {event.description || "Free student event organized at ESTIN."}
              </p>

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3.5 dark:bg-[#0D162B]">
                  <CalendarDays className="h-5 w-5 text-[#1D4ED8] dark:text-blue-400" />
                  <div className="text-xs">
                    <div className="font-semibold text-slate-900 dark:text-white">
                      Date &amp; time
                    </div>
                    <div className="text-slate-500 dark:text-slate-400">
                      {new Date(event.starts_at).toLocaleString()}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3.5 dark:bg-[#0D162B]">
                  <MapPin className="h-5 w-5 text-rose-500" />
                  <div className="text-xs">
                    <div className="font-semibold text-slate-900 dark:text-white">Venue</div>
                    <div className="text-slate-500 dark:text-slate-400">{event.venue}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className={`p-6 ${THEME_TOKENS.surfaceCard}`}>
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Ticket categories (one per student)
              </h2>
              <SeatsBadge remaining={event.total_remaining} />
            </div>

            {reserveError && (
              <div className="mt-4">
                <ErrorBanner message={reserveError} />
              </div>
            )}

            {event.categories.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
                No ticket categories have been published yet.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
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
                          <div className="text-sm font-bold text-slate-900 dark:text-white">
                            {cat.name}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {cat.reserved_count} / {cat.quota} reserved · {cat.remaining} remaining
                          </div>
                        </div>
                      </div>

                      {alreadyHasPass ? (
                        <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                          {existingTicket?.category_id === cat.id
                            ? "Your reserved category"
                            : "1 pass per event limit"}
                        </span>
                      ) : canReserve ? (
                        <button
                          type="button"
                          disabled={isFull || reserveBusyId !== null}
                          onClick={() => void handleReserve(cat.id)}
                          className={`px-5 py-2 text-xs ${THEME_TOKENS.primaryButton}`}
                        >
                          <TicketIcon className="h-3.5 w-3.5" />
                          {reserveBusyId === cat.id
                            ? "Reserving..."
                            : isFull
                              ? "Quota full"
                              : user
                                ? "Reserve free pass"
                                : "Sign in to reserve"}
                        </button>
                      ) : (
                        <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                          Participants only
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right sidebar: Weather + Public Shareable Event QR */}
        <div className="space-y-5">
          <div className={`p-6 ${THEME_TOKENS.surfaceCard}`}>
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300">
                <CloudSun className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Weather Forecast
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Open-Meteo (outdoor ≤ 7 days)
                </p>
              </div>
            </div>

            {!weather ? (
              <div className="mt-4 h-24 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
            ) : weather.available && weather.forecast ? (
              <div className="mt-4 space-y-3">
                <div className="rounded-xl bg-sky-50/80 p-4 dark:bg-sky-950/40">
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {weather.forecast.date} {weather.cached ? "· Cached" : ""}
                  </div>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="font-display text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
                      {Math.round(weather.forecast.temperature_max_c)}°C
                    </span>
                    <span className="text-sm text-slate-500 dark:text-slate-400">
                      / {Math.round(weather.forecast.temperature_min_c)}°C
                    </span>
                  </div>
                  <div className="mt-1 text-sm font-semibold text-sky-700 dark:text-sky-300">
                    {weather.forecast.condition}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="flex items-center gap-2 rounded-xl bg-slate-50 p-2.5 dark:bg-[#0D162B]">
                    <Droplets className="h-4 w-4 text-sky-500" />
                    <span>{weather.forecast.precipitation_probability_pct ?? "—"}% rain</span>
                  </div>
                  <div className="flex items-center gap-2 rounded-xl bg-slate-50 p-2.5 dark:bg-[#0D162B]">
                    <Wind className="h-4 w-4 text-[#1D4ED8] dark:text-blue-400" />
                    <span>
                      {weather.forecast.wind_speed_max_kmh !== null
                        ? `${weather.forecast.wind_speed_max_kmh} km/h`
                        : "—"}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-600 dark:bg-[#0D162B] dark:text-slate-300">
                {weather.message || "Weather forecast unavailable"}
              </div>
            )}
          </div>

          <div className={`p-6 ${THEME_TOKENS.surfaceCard}`}>
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-50 text-[#1D4ED8] dark:bg-blue-500/15 dark:text-blue-300">
                <QrCode className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Public Event QR
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Scan to open this event page
                </p>
              </div>
            </div>

            <div
              ref={publicQrRef}
              className="mt-4 flex flex-col items-center rounded-xl border border-slate-200 bg-white p-4 text-center"
            >
              <QRCodeSVG value={publicEventUrl} size={132} level="M" includeMargin={false} />
              <div className="mt-2 text-xs font-bold text-slate-900">{event.title}</div>
              <div className="text-[10px] font-semibold text-slate-500">
                {event.club.name} · ESTIN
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
      </div>
    </div>
  );
}
