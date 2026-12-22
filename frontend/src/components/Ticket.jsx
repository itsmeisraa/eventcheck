import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { toPng } from "html-to-image";
import { QRCodeSVG } from "qrcode.react";
import {
  CalendarPlus,
  Check,
  CheckCircle2,
  Clock,
  Download,
  MapPin,
  Maximize2,
  Minimize2,
  Share2,
} from "lucide-react";
import { EVENTCHECK_LOGO, getClubColor } from "../theme/colors";
import { downloadEventIcs, formatServerHHMM, getCountdownLabel } from "../utils/calendar";
import { ClubLogo } from "./ClubBadge";

/**
 * Signature horizontal EventCheck pass:
 * - Club-colored top strip with club logo and EventCheck mark
 * - Serial formatted as EC-<year>-<5-digit padded ticket id>
 * - Dashed perforation with top/bottom semicircle notches separating the QR stub
 * - Sweeping scan-line every 3s on VALID; dimmed QR + bounced "CHECKED IN · HH:MM" stamp on USED
 * - One-time shimmer on VALID; max 6° pointer tilt (off on touch & reduced motion); click flips to large QR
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
  const serial = `EC-${year}-${String(ticket.id).padStart(5, "0")}`;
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
      // ignore export errors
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
          text: `My EventCheck pass (${serial}) for ${ticket.event_title}`,
          url: shareUrl,
        });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        setSharedMsg(true);
        window.setTimeout(() => setSharedMsg(false), 1800);
      }
    } catch {
      // ignore cancelled share
    }
  };

  return (
    <motion.div
      initial={
        reduceMotion
          ? { opacity: 0 }
          : printing
            ? { opacity: 0, y: -44, scale: 0.96 }
            : { opacity: 0, y: 14 }
      }
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: printing ? 0.52 : 0.3, ease: [0.16, 1, 0.3, 1] }}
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
        aria-label={`EventCheck pass ${serial}. Click to ${flipped ? "show pass details" : "enlarge QR code"}`}
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          transition: "transform 180ms ease-out",
        }}
        className={`relative cursor-pointer overflow-hidden rounded-[14px] border border-[#E8DFCB] bg-white select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14B8A0] dark:border-[#232C4D] dark:bg-[#131A33] ${
          !isUsed && !reduceMotion ? "ec-ticket-shimmer" : ""
        }`}
      >
        {/* Top Strip in Club's Muted Color with Club Logo + EventCheck Mark */}
        <div
          className="flex items-center justify-between px-5 py-3 text-white"
          style={{ backgroundColor: clubColor }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <ClubLogo
              name={ticket.club_name}
              fallbackColor={clubColor}
              sizeClass="h-7 w-7 rounded-md ring-1 ring-white/40"
            />
            <span className="font-display truncate text-sm font-bold tracking-wide">
              {ticket.club_name}
            </span>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-white/90">
              {ticket.event_type}
            </span>
            <img
              src={EVENTCHECK_LOGO}
              alt="EventCheck"
              className="h-6 w-6 rounded-md ring-1 ring-white/30"
            />
          </div>
        </div>

        {/* Bounced CHECKED IN · HH:MM stamp overlay when USED */}
        {isUsed && (
          <motion.div
            initial={reduceMotion ? { opacity: 1 } : { opacity: 0, scale: 1.55, rotate: -16 }}
            animate={{ opacity: 1, scale: 1, rotate: -9 }}
            transition={{ type: "spring", stiffness: 260, damping: 16 }}
            aria-label={`Checked in at ${usedHHMM}`}
            className="pointer-events-none absolute right-5 top-16 z-30 rounded-lg border-2 border-[#D6423A] bg-white/95 px-3 py-1 font-display text-xs font-bold uppercase tracking-widest text-[#D6423A] shadow-sm dark:border-[#F06C65] dark:bg-[#0B1020]/95 dark:text-[#F06C65]"
          >
            CHECKED IN{usedHHMM ? ` · ${usedHHMM}` : ""}
          </motion.div>
        )}

        {!flipped ? (
          <div className="grid sm:grid-cols-12">
            {/* Main Body */}
            <div className="space-y-4 p-5 sm:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-mono font-semibold tabular-nums tracking-wider text-[#5D6485] dark:text-[#98A3C7]">
                  {serial}
                </span>
                <div className="flex items-center gap-2 text-[#5D6485] dark:text-[#98A3C7]">
                  <span className="font-semibold text-[#1F2A7A] dark:text-[#8FA2FF]">
                    {ticket.category_name}
                  </span>
                  {!isUsed && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="h-3 w-3" />
                        {countdown}
                      </span>
                    </>
                  )}
                </div>
              </div>

              <h3 className="font-display text-xl font-bold leading-snug text-[#141A45] sm:text-2xl dark:text-[#EAF0FF]">
                {ticket.event_title}
              </h3>

              <div className="grid grid-cols-2 gap-3 border-t border-[#E8DFCB]/70 pt-3.5 text-xs dark:border-[#232C4D]">
                <div>
                  <div className="text-[#5D6485] dark:text-[#98A3C7]">Date &amp; time</div>
                  <div className="mt-0.5 font-semibold tabular-nums text-[#141A45] dark:text-[#EAF0FF]">
                    {new Date(ticket.event_starts_at).toLocaleString([], {
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </div>
                </div>
                <div>
                  <div className="text-[#5D6485] dark:text-[#98A3C7]">Venue</div>
                  <div className="mt-0.5 flex items-center gap-1 truncate font-semibold text-[#141A45] dark:text-[#EAF0FF]">
                    <MapPin className="h-3 w-3 shrink-0 text-[#5D6485] dark:text-[#98A3C7]" />
                    <span className="truncate">{ticket.event_venue}</span>
                  </div>
                </div>
                <div className="col-span-2">
                  <div className="text-[#5D6485] dark:text-[#98A3C7]">Holder</div>
                  <div className="mt-0.5 truncate font-semibold text-[#141A45] dark:text-[#EAF0FF]">
                    {holderName}
                  </div>
                </div>
              </div>
            </div>

            {/* Perforated Stub with top & bottom semicircle notches */}
            <div className="relative flex flex-col items-center justify-center border-t-2 border-dashed border-[#E8DFCB] bg-[#FBF5E9]/60 p-5 sm:col-span-4 sm:border-l-2 sm:border-t-0 dark:border-[#232C4D] dark:bg-[#0B1020]/60">
              <span
                aria-hidden="true"
                className="hidden sm:block absolute -left-3 -top-3 h-6 w-6 rounded-full border border-[#E8DFCB] bg-[#FBF5E9] dark:border-[#232C4D] dark:bg-[#0B1020]"
              />
              <span
                aria-hidden="true"
                className="hidden sm:block absolute -left-3 -bottom-3 h-6 w-6 rounded-full border border-[#E8DFCB] bg-[#FBF5E9] dark:border-[#232C4D] dark:bg-[#0B1020]"
              />

              {/* White rounded QR box with sweeping scan line every 3s */}
              <div className="relative overflow-hidden rounded-xl bg-white p-2.5 ring-1 ring-[#E8DFCB]">
                <div className={isUsed ? "opacity-30 grayscale" : ""}>
                  {ticket.qr_token ? (
                    <QRCodeSVG
                      value={ticket.qr_token}
                      size={112}
                      level="M"
                      includeMargin={false}
                      fgColor="#141A45"
                    />
                  ) : (
                    <div className="flex h-[112px] w-[112px] items-center justify-center text-xs text-[#5D6485]">
                      No QR
                    </div>
                  )}
                </div>

                {!isUsed && !reduceMotion && (
                  <motion.div
                    aria-hidden="true"
                    animate={{ y: ["-10%", "115%"] }}
                    transition={{
                      duration: 1.5,
                      repeat: Infinity,
                      repeatDelay: 1.5,
                      ease: "easeInOut",
                    }}
                    className="pointer-events-none absolute inset-x-1 top-0 h-0.5 bg-[#14B8A0]"
                  />
                )}
              </div>

              <div className="mt-2.5 flex items-center gap-2 text-[11px] font-semibold">
                {isUsed ? (
                  <span className="text-[#5D6485] dark:text-[#98A3C7]">USED</span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[#0B8F78] dark:text-[#2DD4B5]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    VALID
                  </span>
                )}
                <span aria-hidden="true" className="text-[#E8DFCB] dark:text-[#232C4D]">·</span>
                <span className="inline-flex items-center gap-1 text-[#1F2A7A] dark:text-[#8FA2FF]">
                  <Maximize2 className="h-3 w-3" />
                  Flip
                </span>
              </div>
            </div>
          </div>
        ) : (
          /* Flipped Large QR View */
          <div className="flex flex-col items-center justify-center gap-3 p-6 text-center">
            <div className="font-mono text-xs font-semibold tabular-nums tracking-widest text-[#5D6485] dark:text-[#98A3C7]">
              {serial} · {ticket.category_name}
            </div>
            <div className="rounded-xl bg-white p-4 ring-1 ring-[#E8DFCB]">
              <div className={isUsed ? "opacity-35 grayscale" : ""}>
                {ticket.qr_token && (
                  <QRCodeSVG
                    value={ticket.qr_token}
                    size={220}
                    level="M"
                    includeMargin={false}
                    fgColor="#141A45"
                  />
                )}
              </div>
            </div>
            <p className="text-xs text-[#5D6485] dark:text-[#98A3C7]">
              Show this QR code at the event entrance. Click anywhere to flip back.
            </p>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1F2A7A] dark:text-[#8FA2FF]">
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
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8DFCB] bg-white px-3.5 py-2 text-xs font-semibold text-[#141A45] transition hover:bg-[#F4ECDC] dark:border-[#232C4D] dark:bg-[#131A33] dark:text-[#EAF0FF] dark:hover:bg-[#1C2545]"
        >
          <CalendarPlus className="h-3.5 w-3.5 text-[#0B8F78] dark:text-[#2DD4B5]" />
          Add to calendar
        </button>

        <button
          type="button"
          onClick={() => void handleDownloadImage()}
          disabled={downloading}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8DFCB] bg-white px-3.5 py-2 text-xs font-semibold text-[#141A45] transition hover:bg-[#F4ECDC] disabled:opacity-50 dark:border-[#232C4D] dark:bg-[#131A33] dark:text-[#EAF0FF] dark:hover:bg-[#1C2545]"
        >
          <Download className="h-3.5 w-3.5 text-[#0B8F78] dark:text-[#2DD4B5]" />
          {downloading ? "Saving..." : "Download as image"}
        </button>

        <button
          type="button"
          onClick={() => void handleShare()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8DFCB] bg-white px-3.5 py-2 text-xs font-semibold text-[#141A45] transition hover:bg-[#F4ECDC] dark:border-[#232C4D] dark:bg-[#131A33] dark:text-[#EAF0FF] dark:hover:bg-[#1C2545]"
        >
          {sharedMsg ? (
            <>
              <Check className="h-3.5 w-3.5 text-[#0B8F78] dark:text-[#2DD4B5]" />
              Link copied
            </>
          ) : (
            <>
              <Share2 className="h-3.5 w-3.5 text-[#0B8F78] dark:text-[#2DD4B5]" />
              Share
            </>
          )}
        </button>
      </div>
    </motion.div>
  );
}
