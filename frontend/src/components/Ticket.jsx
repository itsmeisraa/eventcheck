import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { toPng } from "html-to-image";
import { QRCodeSVG } from "qrcode.react";
import {
  CalendarPlus,
  Check,
  Clock,
  Download,
  MapPin,
  Maximize2,
  Minimize2,
  Share2,
} from "lucide-react";
import { getClubColor } from "../theme/colors";
import { downloadEventIcs, formatServerHHMM, getCountdownLabel } from "../utils/calendar";
import { ClubLogo } from "./ClubBadge";
import { EstinLogo } from "./EstinLogo";

/**
 * Signature horizontal EventCheck pass:
 * - Main body + QR stub separated by dashed perforation with top/bottom semicircle notches
 * - Club-colored top strip with both Club logo and ESTIN logo
 * - Serial EC-<year>-<padded ticket id>
 * - Sweeping scan-line every 3s on VALID, dimmed QR + bounced "CHECKED IN · HH:MM" stamp on USED
 * - Max 6deg pointer tilt (disabled on touch & reduced-motion), click flips to large QR
 */
export function Ticket({ ticket, holderName, printing = false }) {
  const reduceMotion = useReducedMotion();
  const cardRef = useRef(null);

  const [flipped, setFlipped] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [sharedMsg, setSharedMsg] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined" && window.matchMedia) {
      setIsTouchDevice(window.matchMedia("(pointer: coarse)").matches);
    }
  }, []);

  const clubColor = getClubColor(ticket.club_name, ticket.club_color);
  const year = new Date(ticket.event_starts_at).getFullYear() || new Date().getFullYear();
  const serial = `EC-${year}-${String(ticket.id).padStart(4, "0")}`;
  const isUsed = ticket.status === "USED";
  const usedHHMM = formatServerHHMM(ticket.used_at);
  const countdown = getCountdownLabel(ticket.event_starts_at);

  const handlePointerMove = (e) => {
    if (reduceMotion || isTouchDevice || flipped) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -py * 12, ry: px * 12 }); // max +-6deg
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0 });

  const handleDownloadImage = async () => {
    if (!cardRef.current || downloading) return;
    setDownloading(true);
    try {
      const dataUrl = await toPng(cardRef.current, { pixelRatio: 2, cacheBust: true });
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `${serial.toLowerCase()}.png`;
      a.click();
    } catch {
      // ignore
    } finally {
      setDownloading(false);
    }
  };

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/events/${ticket.event_id}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: ticket.event_title,
          text: `My pass (${serial}) for ${ticket.event_title} at ESTIN`,
          url: shareUrl,
        });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        setSharedMsg(true);
        window.setTimeout(() => setSharedMsg(false), 1800);
      }
    } catch {
      // ignore
    }
  };

  return (
    <motion.div
      initial={
        reduceMotion
          ? { opacity: 0 }
          : printing
            ? { opacity: 0, y: -40, scale: 0.96 }
            : { opacity: 0, y: 14 }
      }
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: printing ? 0.5 : 0.32, ease: [0.22, 1, 0.36, 1] }}
      style={{ perspective: 1000 }}
      className="space-y-3"
    >
      <div
        ref={cardRef}
        role="button"
        tabIndex={0}
        onClick={() => setFlipped((f) => !f)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setFlipped((f) => !f);
          }
        }}
        onMouseMove={handlePointerMove}
        onMouseLeave={resetTilt}
        aria-label={`Event pass ${serial}. Click to ${flipped ? "show pass details" : "enlarge QR code"}`}
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          transition: "transform 180ms ease-out",
        }}
        className="relative cursor-pointer overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm select-none focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/40 dark:border-slate-700 dark:bg-[#111C33]"
      >
        {/* Top Strip in Club's Fixed Color with Club Logo + ESTIN Logo */}
        <div
          className="flex items-center justify-between px-5 py-3 text-white"
          style={{ backgroundColor: clubColor }}
        >
          <div className="flex items-center gap-2.5">
            <ClubLogo
              name={ticket.club_name}
              fallbackColor={clubColor}
              sizeClass="h-7 w-7 rounded-lg ring-1 ring-white/40"
            />
            <span className="font-display text-sm font-bold tracking-wide">
              {ticket.club_name}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-black/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
              {ticket.event_type}
            </span>
            <EstinLogo sizeClass="h-7 w-7 rounded-lg" />
          </div>
        </div>

        {/* Bounced CHECKED IN · HH:MM stamp overlay when USED */}
        {isUsed && (
          <motion.div
            initial={reduceMotion ? { opacity: 1 } : { opacity: 0, scale: 1.6, rotate: -18 }}
            animate={{ opacity: 1, scale: 1, rotate: -10 }}
            transition={{ type: "spring", stiffness: 260, damping: 16 }}
            aria-label={`Checked in at ${usedHHMM}`}
            className="pointer-events-none absolute right-6 top-16 z-30 rounded-xl border-4 border-rose-600/85 bg-rose-50/95 px-3.5 py-1.5 font-display text-xs font-bold uppercase tracking-widest text-rose-700 shadow-md dark:border-rose-400 dark:bg-rose-950/90 dark:text-rose-200"
          >
            CHECKED IN{usedHHMM ? ` · ${usedHHMM}` : ""}
          </motion.div>
        )}

        {!flipped ? (
          /* Horizontal 2-part pass: Body (8 cols) + Perforated QR Stub (4 cols) */
          <div className="grid sm:grid-cols-12">
            {/* Main Body */}
            <div className="space-y-4 p-5 sm:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold tracking-wider text-slate-500 dark:text-slate-400">
                  {serial}
                </span>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#1D4ED8] dark:bg-blue-500/15 dark:text-blue-300">
                    {ticket.category_name}
                  </span>
                  {!isUsed && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      <Clock className="h-3 w-3" />
                      {countdown}
                    </span>
                  )}
                </div>
              </div>

              <h3 className="font-display text-xl font-bold leading-snug text-slate-900 dark:text-white">
                {ticket.event_title}
              </h3>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <div className="text-slate-400">Date &amp; time</div>
                  <div className="mt-0.5 font-semibold text-slate-800 dark:text-slate-200">
                    {new Date(ticket.event_starts_at).toLocaleString([], {
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">Venue</div>
                  <div className="mt-0.5 flex items-center gap-1 truncate font-semibold text-slate-800 dark:text-slate-200">
                    <MapPin className="h-3 w-3 shrink-0 text-slate-400" />
                    <span className="truncate">{ticket.event_venue}</span>
                  </div>
                </div>
                <div className="col-span-2">
                  <div className="text-slate-400">Pass holder</div>
                  <div className="mt-0.5 truncate font-semibold text-slate-900 dark:text-white">
                    {holderName}
                  </div>
                </div>
              </div>
            </div>

            {/* Perforated Stub with top & bottom semicircle notches */}
            <div className="relative flex flex-col items-center justify-center border-t-2 border-dashed border-slate-200 bg-slate-50/75 p-5 sm:col-span-4 sm:border-l-2 sm:border-t-0 dark:border-slate-700 dark:bg-[#0D162B]/80">
              <span
                aria-hidden="true"
                className="hidden sm:block absolute -left-3 -top-3 h-6 w-6 rounded-full border border-slate-200 bg-[#FAF9F6] dark:border-slate-700 dark:bg-[#0B1324]"
              />
              <span
                aria-hidden="true"
                className="hidden sm:block absolute -left-3 -bottom-3 h-6 w-6 rounded-full border border-slate-200 bg-[#FAF9F6] dark:border-slate-700 dark:bg-[#0B1324]"
              />

              {/* QR in white rounded box with 3s sweeping scan-line */}
              <div className="relative overflow-hidden rounded-xl bg-white p-2.5 shadow-sm ring-1 ring-slate-200/80">
                <div className={isUsed ? "opacity-35 grayscale" : ""}>
                  {ticket.qr_token ? (
                    <QRCodeSVG value={ticket.qr_token} size={110} level="M" includeMargin={false} />
                  ) : (
                    <div className="flex h-[110px] w-[110px] items-center justify-center text-xs text-slate-400">
                      No QR
                    </div>
                  )}
                </div>

                {!isUsed && !reduceMotion && (
                  <motion.div
                    aria-hidden="true"
                    animate={{ y: ["-10%", "110%"] }}
                    transition={{
                      duration: 1.4,
                      repeat: Infinity,
                      repeatDelay: 1.6,
                      ease: "easeInOut",
                    }}
                    className="pointer-events-none absolute inset-x-1 top-0 h-0.5 bg-[#1D4ED8] shadow-[0_0_8px_#1D4ED8]"
                  />
                )}
              </div>

              <div className="mt-2.5 flex items-center gap-2">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                    isUsed
                      ? "bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                      : "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
                  }`}
                >
                  {ticket.status}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1D4ED8] dark:text-blue-400">
                  <Maximize2 className="h-3 w-3" />
                  Flip
                </span>
              </div>
            </div>
          </div>
        ) : (
          /* Flipped Large QR View */
          <div className="flex flex-col items-center justify-center gap-3 p-6 text-center">
            <div className="font-mono text-xs font-bold tracking-widest text-slate-500">
              {serial} · {ticket.category_name}
            </div>
            <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
              <div className={isUsed ? "opacity-40 grayscale" : ""}>
                {ticket.qr_token && (
                  <QRCodeSVG value={ticket.qr_token} size={216} level="M" includeMargin={false} />
                )}
              </div>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Click anywhere on the pass to flip back
            </p>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] dark:text-blue-400">
              <Minimize2 className="h-3.5 w-3.5" />
              Show details
            </span>
          </div>
        )}
      </div>

      {/* Action buttons below ticket */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() =>
            downloadEventIcs({
              title: ticket.event_title,
              venue: ticket.event_venue,
              startsAt: ticket.event_starts_at,
            })
          }
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-[#111C33] dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <CalendarPlus className="h-3.5 w-3.5 text-[#1D4ED8] dark:text-blue-400" />
          Add to calendar
        </button>

        <button
          type="button"
          onClick={() => void handleDownloadImage()}
          disabled={downloading}
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-[#111C33] dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <Download className="h-3.5 w-3.5 text-[#1D4ED8] dark:text-blue-400" />
          {downloading ? "Saving..." : "Download as image"}
        </button>

        <button
          type="button"
          onClick={() => void handleShare()}
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-[#111C33] dark:text-slate-200 dark:hover:bg-slate-800"
        >
          {sharedMsg ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-600" />
              Link copied
            </>
          ) : (
            <>
              <Share2 className="h-3.5 w-3.5 text-[#1D4ED8] dark:text-blue-400" />
              Share
            </>
          )}
        </button>
      </div>
    </motion.div>
  );
}
