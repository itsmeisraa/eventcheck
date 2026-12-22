import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Html5Qrcode } from "html5-qrcode";
import {
  AlertTriangle,
  Camera,
  CameraOff,
  CheckCircle2,
  Clock,
  FlaskConical,
  History,
  Keyboard,
  QrCode,
  ScanLine,
  ShieldAlert,
  WifiOff,
  X,
  XCircle,
} from "lucide-react";
import { CallChip } from "../components/CallChip";
import { EditorialPageHero } from "../components/EditorialPageHero";
import { ErrorBanner } from "../components/ErrorBanner";
import { FadeContent } from "../components/FadeContent";
import { useAuth } from "../context/AuthContext";
import { api, USE_MOCK, type DemoScanToken } from "../services/api";
import { listEvents } from "../services/eventsApi";
import { validateScan } from "../services/scanApi";
import { soundManager } from "../services/soundManager";
import { THEME_TOKENS } from "../theme/colors";
import type { EventItem, ScanResult } from "../types/api";
import { formatServerHHMM } from "../utils/calendar";

interface ScanFailure {
  title: string;
  message: string;
  code: string;
  usedAt?: string;
}

interface HistoryEntry {
  key: string;
  ok: boolean;
  label: string;
  detail: string;
  time: string;
}

function getErrInfo(err: unknown): {
  code: string;
  message: string;
  usedAt?: string;
  status?: number;
} {
  if (err && typeof err === "object") {
    const o = err as { code?: string; message?: string; usedAt?: string; status?: number };
    return {
      code:
        o.code ||
        (o.status === 403
          ? "UNAUTHORIZED"
          : o.status === 0
            ? "NETWORK_ERROR"
            : "INVALID_SIGNATURE"),
      message: o.message || "Could not validate this ticket.",
      usedAt: o.usedAt,
      status: o.status,
    };
  }
  return { code: "NETWORK_ERROR", message: "Network error. Please check your connection." };
}

export function ScannerPage() {
  const { user } = useAuth();
  const reduceMotion = useReducedMotion();
  const [searchParams] = useSearchParams();

  const [events, setEvents] = useState<EventItem[]>([]);
  const [selectedEventId, setSelectedEventId] = useState(searchParams.get("event") ?? "");

  const [tokenInput, setTokenInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [failure, setFailure] = useState<ScanFailure | null>(null);
  const [showOverlay, setShowOverlay] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [lastToken, setLastToken] = useState("");
  const [lastDurationMs, setLastDurationMs] = useState<number | undefined>(undefined);

  const [starting, setStarting] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const busyRef = useRef(false);
  const scanLockRef = useRef(false);

  const demoTokens = useMemo<DemoScanToken[]>(() => {
    if (!USE_MOCK) return [];
    return api.getDemoScanTokens(user?.club_id ?? null);
  }, [user?.club_id]);

  useEffect(() => {
    const clubId = user?.club_id;
    if (clubId == null) return;
    let cancelled = false;
    listEvents({ club_id: clubId })
      .then((data) => {
        if (!cancelled) setEvents(data);
      })
      .catch(() => {});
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
        // Already stopped
      }
    }
  }, []);

  useEffect(() => {
    return () => {
      void stopCamera();
    };
  }, [stopCamera]);

  const vibrate = (pattern: number | number[]) => {
    try {
      navigator.vibrate?.(pattern);
    } catch {
      // Not supported
    }
  };

  const handleValidate = useCallback(
    async (rawToken: string) => {
      const token = rawToken.trim();
      if (!token) {
        setFailure({
          title: "No ticket token",
          message: "Scan a student QR code or paste its token below.",
          code: "EMPTY_TOKEN",
        });
        setShowOverlay(true);
        return;
      }
      if (busyRef.current) return;
      busyRef.current = true;
      setBusy(true);
      setLastToken(token);
      setLastDurationMs(undefined);
      setResult(null);
      setFailure(null);
      const t0 = performance.now();

      const eventId = selectedEventId ? Number(selectedEventId) : undefined;

      try {
        const response = await validateScan(token, eventId);
        setLastDurationMs(performance.now() - t0);
        setResult(response);
        setShowOverlay(true);
        setTokenInput("");
        soundManager.playScanOk();
        vibrate(90);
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
          ].slice(0, 8),
        );
      } catch (err) {
        setLastDurationMs(performance.now() - t0);
        const info = getErrInfo(err);
        let nextFailure: ScanFailure;
        if (info.code === "ALREADY_USED") {
          const hhmm = formatServerHHMM(info.usedAt);
          nextFailure = {
            title: "Already checked in",
            message: hhmm
              ? `Already scanned at ${hhmm}. Each ticket can only enter once.`
              : info.message,
            code: "ALREADY_USED",
            usedAt: info.usedAt,
          };
        } else if (info.code === "WRONG_EVENT") {
          nextFailure = {
            title: "Wrong event",
            message: info.message,
            code: "WRONG_EVENT",
          };
        } else if (info.code === "WRONG_CLUB") {
          nextFailure = {
            title: "Wrong club",
            message: info.message,
            code: "WRONG_CLUB",
          };
        } else if (info.code === "UNAUTHORIZED") {
          nextFailure = {
            title: "Unauthorized scanner",
            message: info.message,
            code: "UNAUTHORIZED",
          };
        } else if (info.code === "NETWORK_ERROR") {
          nextFailure = {
            title: "Network error",
            message: "Could not reach the server to verify this ticket. Please try again.",
            code: "NETWORK_ERROR",
          };
        } else {
          nextFailure = {
            title: "Invalid signature / ticket",
            message: info.message || "This QR token could not be verified.",
            code: info.code || "INVALID_SIGNATURE",
          };
        }
        setFailure(nextFailure);
        setShowOverlay(true);
        soundManager.playScanErr();
        vibrate([90, 60, 90]);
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
          ].slice(0, 8),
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
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (decodedText) => {
          if (busyRef.current || scanLockRef.current) return;
          scanLockRef.current = true;
          void (async () => {
            await stopCamera();
            scanLockRef.current = false;
            await handleValidate(decodedText);
          })();
        },
        () => {},
      );
    } catch {
      scannerRef.current = null;
      setCameraActive(false);
      setCameraError(
        "Camera unavailable or permission denied. Use manual token entry or demo tokens below.",
      );
    } finally {
      setStarting(false);
    }
  };

  const handleManualSubmit = (e: FormEvent) => {
    e.preventDefault();
    void handleValidate(tokenInput);
  };

  const dismissOverlay = () => {
    setShowOverlay(false);
  };

  return (
    <div className="space-y-6">
      <EditorialPageHero
        accentColor="#0A9B7E"
        eyebrow="Live entrance validation"
        title="Door Check-In Scanner"
        description="Verified by the server before granting entry. A second scan always reports the original check-in timestamp."
        icon={
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#0A9B7E]/10 text-[#0A9B7E] dark:bg-[#2DD4B5]/15 dark:text-[#2DD4B5]">
            <ScanLine className="h-6 w-6" />
          </div>
        }
        stats={[
          { label: "Club events", value: events.length, accent: true },
          { label: "Scans this session", value: history.length },
          { label: "Accepted", value: history.filter((h) => h.ok).length },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <label
              htmlFor="scan-event"
              className="text-xs font-semibold text-[#535D7C] dark:text-[#98A3C7]"
            >
              Event filter
            </label>
            <select
              id="scan-event"
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
              className={`${THEME_TOKENS.inputBase} w-full px-3.5 py-2 text-sm sm:w-64`}
            >
              <option value="">Any event ({user?.club?.name || "my club"})</option>
              {events.map((ev) => (
                <option key={ev.id} value={String(ev.id)}>
                  {ev.title}
                </option>
              ))}
            </select>
          </div>
        }
      />

      <FadeContent
        effect="fade"
        duration={0.4}
        trigger="mount"
        className="grid gap-5 lg:grid-cols-2"
      >
        {/* Viewfinder + Camera + Manual Fallback */}
        <section className={`${THEME_TOKENS.surfaceCard} p-4 sm:p-6`}>
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#14205B] text-white dark:bg-[#8FA2FF] dark:text-[#0B1020]">
              <ScanLine className="h-5 w-5" />
            </span>
            <div>
              <h3 className="font-display text-base font-bold text-[#0F1B44] dark:text-[#EAF0FF]">
                Scan Ticket QR
              </h3>
              <p className="text-xs text-[#535D7C] dark:text-[#98A3C7]">
                Mobile camera viewfinder with instant fallback
              </p>
            </div>
          </div>

          <div className="mt-4">
            <CallChip
              status={busy ? "running" : result ? "success" : failure ? "error" : "idle"}
              icon="search"
              label={
                busy
                  ? "Verifying ticket signature..."
                  : result
                    ? `Accepted · ${result.participant_name}`
                    : failure
                      ? failure.title
                      : "Scanner ready"
              }
              detail={
                busy
                  ? "Checking club access and duplicate scan lock"
                  : result
                    ? `Checked in at ${formatServerHHMM(result.used_at)}`
                    : failure
                      ? failure.message
                      : "Point camera or tap a test ticket"
              }
              elapsedMs={busy ? undefined : lastDurationMs}
              onRetry={failure && lastToken ? () => void handleValidate(lastToken) : undefined}
              className="w-full"
            />
          </div>

          {cameraError && (
            <div className="mt-4">
              <ErrorBanner message={cameraError} />
            </div>
          )}

          {/* Viewfinder frame with 4 corner brackets & sweeping line */}
          <div className="relative mt-5 overflow-hidden rounded-xl border border-[#E8DFCB] bg-[#0B1020] dark:border-[#232C4D]">
            <div
              id="ec-scanner-video"
              className={cameraActive ? "min-h-[260px] w-full" : "hidden"}
            />

            {!cameraActive && (
              <div className="relative flex min-h-[240px] flex-col items-center justify-center px-6 py-8 text-center">
                {/* 4 corner brackets */}
                <span className="pointer-events-none absolute left-5 top-5 h-7 w-7 rounded-tl-md border-l-[3px] border-t-[3px] border-[#14B8A0]" />
                <span className="pointer-events-none absolute right-5 top-5 h-7 w-7 rounded-tr-md border-r-[3px] border-t-[3px] border-[#14B8A0]" />
                <span className="pointer-events-none absolute bottom-5 left-5 h-7 w-7 rounded-bl-md border-b-[3px] border-l-[3px] border-[#14B8A0]" />
                <span className="pointer-events-none absolute bottom-5 right-5 h-7 w-7 rounded-br-md border-b-[3px] border-r-[3px] border-[#14B8A0]" />

                {/* Sweeping scan line */}
                {!reduceMotion && (
                  <span className="pointer-events-none absolute left-8 right-8 top-1/2 h-0.5 -translate-y-1/2 bg-[#2DD4B5]/70 ec-scan-sweep" />
                )}

                <QrCode className="h-12 w-12 text-[#EAF0FF]/60" />
                <p className="mt-3 text-xs font-medium text-[#98A3C7]">
                  Point your camera at a student&apos;s EventCheck QR pass
                </p>
                <button
                  type="button"
                  onClick={() => void startCamera()}
                  disabled={starting || busy}
                  className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#14B8A0] px-4 py-2 text-xs font-bold text-[#0B1020] transition hover:bg-[#2DD4B5] disabled:opacity-60"
                >
                  <Camera className="h-4 w-4" />
                  {starting ? "Starting camera..." : "Start camera"}
                </button>
              </div>
            )}

            {cameraActive && (
              <>
                <span className="pointer-events-none absolute left-4 top-4 h-7 w-7 rounded-tl-md border-l-[3px] border-t-[3px] border-[#2DD4B5]" />
                <span className="pointer-events-none absolute right-4 top-4 h-7 w-7 rounded-tr-md border-r-[3px] border-t-[3px] border-[#2DD4B5]" />
                <span className="pointer-events-none absolute bottom-4 left-4 h-7 w-7 rounded-bl-md border-b-[3px] border-l-[3px] border-[#2DD4B5]" />
                <span className="pointer-events-none absolute bottom-4 right-4 h-7 w-7 rounded-br-md border-b-[3px] border-r-[3px] border-[#2DD4B5]" />
                <button
                  type="button"
                  onClick={() => void stopCamera()}
                  className="absolute bottom-3 left-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-lg bg-[#0B1020]/85 px-3.5 py-2 text-xs font-semibold text-white"
                >
                  <CameraOff className="h-3.5 w-3.5" />
                  Stop camera
                </button>
              </>
            )}
          </div>

          <div className="my-5 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-wider text-[#5D6485] dark:text-[#98A3C7]">
            <span className="h-px flex-1 bg-[#E8DFCB] dark:bg-[#232C4D]" />
            or paste token
            <span className="h-px flex-1 bg-[#E8DFCB] dark:bg-[#232C4D]" />
          </div>

          <form onSubmit={handleManualSubmit} className="space-y-3">
            <label
              htmlFor="scan-token"
              className="flex items-center gap-1.5 text-xs font-semibold text-[#141A45] dark:text-[#EAF0FF]"
            >
              <Keyboard className="h-3.5 w-3.5" />
              Manual QR token entry
            </label>
            <textarea
              id="scan-token"
              rows={2}
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              placeholder="ec1.eyJ0aWNrZXRfaWQiOi..."
              className={`${THEME_TOKENS.inputBase} px-3.5 py-2.5 font-mono text-xs`}
            />
            <button
              type="submit"
              disabled={busy || !tokenInput.trim()}
              className={`w-full px-4 py-2.5 text-sm ${THEME_TOKENS.primaryButton}`}
            >
              <QrCode className="h-4 w-4" />
              {busy ? "Verifying..." : "Validate ticket"}
            </button>
          </form>
        </section>

        {/* Demo tokens (mock mode) + scan log */}
        <div className="space-y-5">
          {USE_MOCK && demoTokens.length > 0 && (
            <section className={`${THEME_TOKENS.surfaceCard} p-5 sm:p-6`}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FlaskConical className="h-4 w-4 text-[#0A9B7E] dark:text-[#2DD4B5]" />
                  <h3 className="font-display text-sm font-bold text-[#0F1B44] dark:text-[#EAF0FF]">
                    Quick Test Tickets (Mock Mode)
                  </h3>
                </div>
                <span className="text-[11px] text-[#535D7C] dark:text-[#98A3C7]">Tap to scan</span>
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {demoTokens.slice(0, 6).map((dt) => (
                  <button
                    key={dt.ticket_id}
                    type="button"
                    disabled={busy}
                    onClick={() => void handleValidate(dt.token)}
                    className="rounded-xl border border-[#E8DFCB] bg-white p-2.5 text-left transition hover:border-[#0A9B7E] disabled:opacity-50 dark:border-[#232C4D] dark:bg-[#0B1020] dark:hover:border-[#2DD4B5]"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="truncate text-xs font-semibold text-[#0F1B44] dark:text-[#EAF0FF]">
                        {dt.participant_name}
                      </span>
                      <span
                        className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          dt.status === "USED"
                            ? "bg-[#E8DFCB] text-[#535D7C] dark:bg-[#232C4D] dark:text-[#98A3C7]"
                            : dt.same_club
                              ? "bg-[#0A9B7E]/15 text-[#0A9B7E] dark:text-[#2DD4B5]"
                              : "bg-[#D98A0B]/15 text-[#B46E05] dark:text-[#F5B041]"
                        }`}
                      >
                        {dt.status === "USED" ? "USED" : dt.same_club ? "VALID" : "OTHER CLUB"}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-[#535D7C] dark:text-[#98A3C7]">
                      {dt.club_name} · {dt.event_title}
                    </p>
                  </button>
                ))}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleValidate("ec1.tampered.bad_signature")}
                  className="rounded-lg border border-[#D6423A]/30 bg-[#D6423A]/8 p-2.5 text-left transition hover:border-[#D6423A]"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#D6423A]">Test forged QR</span>
                    <span className="rounded bg-[#D6423A]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#D6423A]">
                      INVALID
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#5D6485] dark:text-[#98A3C7]">
                    Simulates invalid signature rejection
                  </p>
                </button>
              </div>
            </section>
          )}

          {/* Session history */}
          <section className={`${THEME_TOKENS.surfaceCard} p-5 sm:p-6`}>
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-[#5D6485] dark:text-[#98A3C7]" />
              <h3 className="font-display text-base font-bold text-[#141A45] dark:text-[#EAF0FF]">
                Recent Scans
              </h3>
            </div>

            {history.length === 0 ? (
              <p className="mt-3 text-xs text-[#5D6485] dark:text-[#98A3C7]">
                Tickets validated in this session will appear here.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-[#E8DFCB] dark:divide-[#232C4D]">
                {history.map((entry) => (
                  <li key={entry.key} className="flex items-start gap-3 py-2.5">
                    {entry.ok ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0B8F78] dark:text-[#2DD4B5]" />
                    ) : (
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D6423A]" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-[#141A45] dark:text-[#EAF0FF]">
                        {entry.label}
                      </p>
                      <p className="truncate text-[11px] text-[#5D6485] dark:text-[#98A3C7]">
                        {entry.detail}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-[11px] font-medium tabular-nums text-[#5D6485] dark:text-[#98A3C7]">
                      {entry.time}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </FadeContent>

      {/* Full-screen result overlay (only shown after backend/mock responds) */}
      <AnimatePresence>
        {showOverlay && (result || failure) && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0.08 : 0.18 }}
            role="dialog"
            aria-modal="true"
            className={`fixed inset-0 z-[90] flex flex-col items-center justify-center p-6 text-center ${
              result
                ? "bg-[#0B8F78] text-white"
                : failure?.code === "ALREADY_USED"
                  ? "bg-[#B46E05] text-white"
                  : "bg-[#B52F28] text-white"
            }`}
          >
            <button
              type="button"
              onClick={dismissOverlay}
              aria-label="Close scan result"
              className="absolute right-5 top-5 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
            >
              <X className="h-5 w-5" />
            </button>

            <motion.div
              initial={reduceMotion ? false : { scale: 0.9, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 320, damping: 24 }}
              className="flex max-w-md flex-col items-center"
            >
              {result ? (
                <>
                  <CheckCircle2 className="h-20 w-20 text-white" />
                  <p className="mt-4 text-xs font-bold uppercase tracking-widest text-white/85">
                    Accepted · Entry Granted
                  </p>
                  <h2 className="mt-2 font-display text-3xl font-bold">
                    {result.participant_name}
                  </h2>
                  <p className="mt-1 text-sm text-white/90">
                    {result.event_title} · {result.category_name}
                  </p>
                  <div className="mt-5 inline-flex items-center gap-2 rounded-lg bg-white/15 px-4 py-2 text-sm font-semibold">
                    <Clock className="h-4 w-4" />
                    Checked in at {formatServerHHMM(result.used_at)}
                  </div>
                </>
              ) : failure ? (
                <>
                  {failure.code === "NETWORK_ERROR" ? (
                    <WifiOff className="h-20 w-20 text-white" />
                  ) : failure.code === "ALREADY_USED" ? (
                    <AlertTriangle className="h-20 w-20 text-white" />
                  ) : failure.code === "WRONG_CLUB" || failure.code === "UNAUTHORIZED" ? (
                    <ShieldAlert className="h-20 w-20 text-white" />
                  ) : (
                    <XCircle className="h-20 w-20 text-white" />
                  )}
                  <p className="mt-4 text-xs font-bold uppercase tracking-widest text-white/85">
                    Rejected · {failure.code}
                  </p>
                  <h2 className="mt-2 font-display text-3xl font-bold">{failure.title}</h2>
                  <p className="mt-2 text-base text-white/95">{failure.message}</p>
                  {failure.code === "ALREADY_USED" && failure.usedAt && (
                    <div className="mt-5 inline-flex items-center gap-2 rounded-lg bg-white/20 px-4 py-2 text-sm font-bold">
                      <Clock className="h-4 w-4" />
                      Original scan: {formatServerHHMM(failure.usedAt)}
                    </div>
                  )}
                </>
              ) : null}

              <button
                type="button"
                onClick={dismissOverlay}
                className="mt-8 rounded-lg bg-white px-7 py-3 text-sm font-bold text-[#141A45] transition hover:opacity-90"
              >
                Scan next ticket
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
