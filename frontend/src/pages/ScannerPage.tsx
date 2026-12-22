import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { Html5Qrcode } from "html5-qrcode";
import {
  AlertTriangle,
  Camera,
  CameraOff,
  CheckCircle2,
  Clock,
  History,
  Keyboard,
  QrCode,
  RotateCcw,
  ScanLine,
  XCircle,
} from "lucide-react";
import { ErrorBanner } from "../components/ErrorBanner";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../services/apiClient";
import { listEvents } from "../services/eventsApi";
import { validateScan } from "../services/scanApi";
import { THEME_TOKENS } from "../theme/colors";
import type { EventItem, ScanResult } from "../types/api";
import { formatServerHHMM } from "../utils/calendar";

interface ScanFailure {
  title: string;
  message: string;
  code?: string;
  usedAt?: string;
}

interface HistoryEntry {
  key: string;
  ok: boolean;
  label: string;
  detail: string;
  time: string;
}

export function ScannerPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();

  const [events, setEvents] = useState<EventItem[]>([]);
  const [selectedEventId, setSelectedEventId] = useState(searchParams.get("event") ?? "");

  const [tokenInput, setTokenInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [failure, setFailure] = useState<ScanFailure | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);

  const [starting, setStarting] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const busyRef = useRef(false);
  const scanLockRef = useRef(false);

  useEffect(() => {
    const clubId = user?.club_id;
    if (clubId == null) return;
    let cancelled = false;
    listEvents({ club_id: clubId })
      .then((data) => {
        if (!cancelled) setEvents(data);
      })
      .catch(() => {
        // Event filter is optional; manual scanning still works without it.
      });
    return () => {
      cancelled = true;
    };
  }, [user?.club_id]);

  const stopCamera = useCallback(async () => {
    const scanner = scannerRef.current;
    scannerRef.current = null;
    setCameraActive(false);
    if (scanner) {
      try {
        if (scanner.isScanning) {
          await scanner.stop();
        }
        scanner.clear();
      } catch {
        // Scanner was already stopped.
      }
    }
  }, []);

  useEffect(() => {
    return () => {
      void stopCamera();
    };
  }, [stopCamera]);

  const handleValidate = useCallback(
    async (rawToken: string) => {
      const token = rawToken.trim();
      if (!token) {
        setFailure({
          title: "No pass token",
          message: "Scan a participant QR code or paste its token to validate it.",
        });
        return;
      }
      if (busyRef.current) return;
      busyRef.current = true;
      setBusy(true);
      setResult(null);
      setFailure(null);

      const eventId = selectedEventId ? Number(selectedEventId) : undefined;

      try {
        const response = await validateScan(token, eventId);
        setResult(response);
        setTokenInput("");
        setHistory((prev) =>
          [
            {
              key: `${Date.now()}-${response.ticket_id}`,
              ok: true,
              label: response.participant_name,
              detail: `${response.event_title} · ${response.category_name}`,
              time: formatServerHHMM(response.used_at),
            },
            ...prev,
          ].slice(0, 6),
        );
      } catch (err) {
        let nextFailure: ScanFailure;
        if (err instanceof ApiError) {
          if (err.code === "ALREADY_USED") {
            const hhmm = formatServerHHMM(err.usedAt);
            nextFailure = {
              title: "Pass already used",
              message: hhmm
                ? `Already scanned at ${hhmm}. Each pass can only be used once.`
                : err.message,
              code: err.code,
              usedAt: err.usedAt,
            };
          } else if (err.code === "WRONG_EVENT") {
            nextFailure = {
              title: "Wrong event",
              message: err.message,
              code: err.code,
            };
          } else if (err.code === "WRONG_CLUB") {
            nextFailure = {
              title: "Not your club",
              message: err.message,
              code: err.code,
            };
          } else if (err.code === "TICKET_NOT_FOUND") {
            nextFailure = {
              title: "Unknown pass",
              message: err.message,
              code: err.code,
            };
          } else {
            nextFailure = {
              title: "Invalid pass",
              message: err.message,
              code: err.code,
            };
          }
        } else {
          nextFailure = {
            title: "Validation failed",
            message: "Could not validate the pass. Check your connection and try again.",
          };
        }
        setFailure(nextFailure);
        setHistory((prev) =>
          [
            {
              key: `${Date.now()}-fail`,
              ok: false,
              label: nextFailure.title,
              detail: nextFailure.message,
              time: new Date().toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
                hour12: false,
              }),
            },
            ...prev,
          ].slice(0, 6),
        );
      } finally {
        busyRef.current = false;
        setBusy(false);
      }
    },
    [selectedEventId],
  );

  const startCamera = async () => {
    if (starting || cameraActive) return;
    setCameraError(null);
    setStarting(true);
    setCameraActive(true);
    try {
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => resolve());
      });
      const scanner = new Html5Qrcode("ec-scanner-video");
      scannerRef.current = scanner;
      await scanner.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 230, height: 230 } },
        (decodedText) => {
          if (busyRef.current || scanLockRef.current) return;
          scanLockRef.current = true;
          void (async () => {
            await stopCamera();
            scanLockRef.current = false;
            await handleValidate(decodedText);
          })();
        },
        () => {
          // No QR in this frame; keep scanning.
        },
      );
    } catch {
      scannerRef.current = null;
      setCameraActive(false);
      setCameraError(
        "Camera unavailable or permission denied. Check browser permissions or use manual entry below.",
      );
    } finally {
      setStarting(false);
    }
  };

  const handleManualSubmit = (e: FormEvent) => {
    e.preventDefault();
    void handleValidate(tokenInput);
  };

  const clearOutcome = () => {
    setResult(null);
    setFailure(null);
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Entrance Check-in
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            First scan marks a pass as used. Any later scan of the same pass is rejected with the
            original check-in time.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label
            htmlFor="scan-event"
            className="text-xs font-semibold text-slate-600 dark:text-slate-300"
          >
            Event
          </label>
          <select
            id="scan-event"
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
            className={`${THEME_TOKENS.inputBase} px-3.5 py-2 text-sm sm:w-64`}
          >
            <option value="">Any event (my club)</option>
            {events.map((ev) => (
              <option key={ev.id} value={String(ev.id)}>
                {ev.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Scanner input card */}
        <section className={`${THEME_TOKENS.surfaceCard} p-5 sm:p-6`}>
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1D4ED8] text-white dark:bg-[#2563EB]">
              <ScanLine className="h-5 w-5" />
            </span>
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Scan a participant QR
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Use the camera or enter the token manually.
              </p>
            </div>
          </div>

          {cameraError && (
            <div className="mt-4">
              <ErrorBanner message={cameraError} />
            </div>
          )}

          <div className="mt-5">
            <div
              className={
                cameraActive
                  ? "overflow-hidden rounded-2xl border border-slate-200 bg-black dark:border-slate-700"
                  : "hidden"
              }
            >
              <div id="ec-scanner-video" className="w-full" />
            </div>

            {!cameraActive ? (
              <button
                type="button"
                onClick={() => void startCamera()}
                disabled={starting || busy}
                className={`w-full px-4 py-2.5 text-sm ${THEME_TOKENS.primaryButton}`}
              >
                <Camera className="h-4 w-4" />
                {starting ? "Starting camera..." : "Start camera scan"}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void stopCamera()}
                className={`w-full px-4 py-2.5 text-sm ${THEME_TOKENS.secondaryButton}`}
              >
                <CameraOff className="h-4 w-4" />
                Stop camera
              </button>
            )}
          </div>

          <div className="my-5 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <span className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
            or
            <span className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
          </div>

          <form onSubmit={handleManualSubmit} className="space-y-3">
            <label
              htmlFor="scan-token"
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              <Keyboard className="h-3.5 w-3.5" />
              Manual pass token
            </label>
            <textarea
              id="scan-token"
              rows={3}
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              placeholder="Paste the QR token from the participant's pass..."
              className={`${THEME_TOKENS.inputBase} px-3.5 py-2.5 font-mono text-xs`}
            />
            <button
              type="submit"
              disabled={busy || !tokenInput.trim()}
              className={`w-full px-4 py-2.5 text-sm ${THEME_TOKENS.primaryButton}`}
            >
              <QrCode className="h-4 w-4" />
              {busy ? "Validating..." : "Validate pass"}
            </button>
          </form>

          <p className="mt-4 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
            Signed in as <span className="font-semibold">{user?.full_name}</span>
            {user?.club ? ` · ${user.club.name}` : ""}. Only passes for your club&apos;s events can
            be scanned from this account.
          </p>
        </section>

        {/* Outcome + history */}
        <div className="space-y-5">
          <section className={`${THEME_TOKENS.surfaceCard} p-5 sm:p-6`}>
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Last scan result
              </h3>
              {(result || failure) && (
                <button
                  type="button"
                  onClick={clearOutcome}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:underline dark:text-blue-400"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
              )}
            </div>

            <div className="mt-4">
              {busy ? (
                <div className="flex items-center gap-3 rounded-2xl border border-blue-200 bg-blue-50 px-4 py-5 text-sm font-medium text-blue-800 dark:border-blue-500/30 dark:bg-blue-950/40 dark:text-blue-200">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" />
                  Validating pass with the server...
                </div>
              ) : result ? (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/90 p-5 dark:border-emerald-500/30 dark:bg-emerald-950/40">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="mt-0.5 h-7 w-7 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                        {result.code} · Check-in confirmed
                      </p>
                      <h4 className="font-display mt-1 text-xl font-bold text-slate-900 dark:text-white">
                        {result.participant_name}
                      </h4>
                      <p className="truncate text-xs text-slate-600 dark:text-slate-300">
                        {result.participant_email}
                      </p>
                      <dl className="mt-4 grid gap-2 text-xs sm:grid-cols-2">
                        <div>
                          <dt className="text-slate-500 dark:text-slate-400">Event</dt>
                          <dd className="font-semibold text-slate-900 dark:text-white">
                            {result.event_title}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-slate-500 dark:text-slate-400">Category</dt>
                          <dd className="font-semibold text-slate-900 dark:text-white">
                            {result.category_name}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-slate-500 dark:text-slate-400">Checked in at</dt>
                          <dd className="inline-flex items-center gap-1 font-semibold text-slate-900 dark:text-white">
                            <Clock className="h-3.5 w-3.5" />
                            {formatServerHHMM(result.used_at) || "now"}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-slate-500 dark:text-slate-400">Ticket ID</dt>
                          <dd className="font-semibold text-slate-900 dark:text-white">
                            #{result.ticket_id}
                          </dd>
                        </div>
                      </dl>
                    </div>
                  </div>
                </div>
              ) : failure ? (
                <div className="rounded-2xl border border-rose-200 bg-rose-50/90 p-5 dark:border-rose-500/30 dark:bg-rose-950/40">
                  <div className="flex items-start gap-3">
                    <XCircle className="mt-0.5 h-7 w-7 shrink-0 text-rose-600 dark:text-rose-400" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                        Rejected{failure.code ? ` · ${failure.code}` : ""}
                      </p>
                      <h4 className="font-display mt-1 text-lg font-bold text-slate-900 dark:text-white">
                        {failure.title}
                      </h4>
                      <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
                        {failure.message}
                      </p>
                      {failure.code === "ALREADY_USED" && failure.usedAt && (
                        <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-rose-700 shadow-sm dark:bg-rose-900/50 dark:text-rose-100">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          Original scan time: {formatServerHHMM(failure.usedAt)}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/60 px-4 py-8 text-center dark:border-slate-700 dark:bg-[#0D162B]/60">
                  <QrCode className="mx-auto h-9 w-9 text-slate-300 dark:text-slate-600" />
                  <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                    Waiting for a pass to scan.
                  </p>
                </div>
              )}
            </div>
          </section>

          <section className={`${THEME_TOKENS.surfaceCard} p-5 sm:p-6`}>
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-slate-400" />
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Recent scans
              </h3>
            </div>

            {history.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                Validated passes from this session will appear here.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
                {history.map((entry) => (
                  <li key={entry.key} className="flex items-start gap-3 py-2.5">
                    {entry.ok ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                        {entry.label}
                      </p>
                      <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {entry.detail}
                      </p>
                    </div>
                    <span className="shrink-0 text-[11px] font-medium tabular-nums text-slate-500 dark:text-slate-400">
                      {entry.time}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
