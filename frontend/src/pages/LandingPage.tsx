import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  MapPin,
} from "lucide-react";
import { AccordionGallery } from "../components/AccordionGallery";
import { ClubLogo } from "../components/ClubBadge";
import { EditorialBackdrop } from "../components/EditorialBackdrop";
import { EventCard } from "../components/EventCard";
import { FadeContent } from "../components/FadeContent";
import { AnimatedCounter } from "../components/landing/AnimatedCounter";
import { HowItWorksSection } from "../components/landing/HowItWorksSection";
import { OpenToEveryoneSection } from "../components/landing/OpenToEveryoneSection";
import { ScanToJoinSection } from "../components/landing/ScanToJoinSection";
import { LiquidDrag } from "../components/LiquidDrag";
import { MaskedHeading } from "../components/MaskedHeading";
import { PublicNavbar } from "../components/PublicNavbar";
import { ScrollProgressBar } from "../components/ScrollProgressBar";
import { SiteFooter } from "../components/SiteFooter";
import { WordReveal } from "../components/WordReveal";
import { getClubContent } from "../content/clubs";
import { useTheme } from "../context/ThemeContext";
import { listClubs, listEvents } from "../services/eventsApi";
import { getClubColor, getClubLogo, getClubSlideTheme } from "../theme/colors";
import type { Club, EventItem } from "../types/api";
import { renderHeadingMeshDataUrl } from "../utils/passArt";

gsap.registerPlugin(ScrollTrigger);

export function LandingPage() {
  const reduceMotion = useReducedMotion();
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const heroRef = useRef<HTMLElement | null>(null);

  const [clubs, setClubs] = useState<Club[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);

  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const heroCardY = useTransform(heroScroll, [0, 1], [0, -28]);

  useEffect(() => {
    if (reduceMotion) return;
    const lenis = new Lenis({ duration: 1.0, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);
    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, [reduceMotion]);

  useEffect(() => {
    Promise.all([listClubs(), listEvents()])
      .then(([c, e]) => {
        setClubs(c);
        setEvents(e);
        window.setTimeout(() => ScrollTrigger.refresh(), 80);
      })
      .catch(() => {});
  }, []);

  const upcomingEvents = useMemo(
    () => events.filter((e) => new Date(e.starts_at).getTime() >= Date.now()),
    [events],
  );

  const thisWeekEvents = useMemo(() => {
    const now = Date.now();
    const weekMs = 14 * 24 * 60 * 60 * 1000;
    const within = upcomingEvents.filter((e) => new Date(e.starts_at).getTime() - now <= weekMs);
    return (within.length > 0 ? within : upcomingEvents).slice(0, 3);
  }, [upcomingEvents]);

  const spotlightEvent = thisWeekEvents[0] || events[0] || null;

  const famousEvents = useMemo(
    () =>
      (events.filter((e) => e.is_featured).length > 0
        ? events.filter((e) => e.is_featured)
        : events
      ).slice(0, 5),
    [events],
  );

  const clubItems = useMemo(
    () =>
      clubs.map((club) => {
        const content = getClubContent(club.slug);
        const slideTheme = getClubSlideTheme(club.name, isDark);
        const eventCount = events.filter((e) => e.club_id === club.id).length;
        return {
          title: club.name,
          image: getClubLogo(club.name),
          background: slideTheme.bg,
          color: slideTheme.fg,
          imageScale: 0.9,
          alt: `${content?.tagline || club.description} (${eventCount} events)`,
          href: `/clubs/${club.slug}`,
        };
      }),
    [clubs, events, isDark],
  );

  const totalSeats = events.reduce((s, e) => s + e.total_quota, 0);
  const totalReserved = events.reduce((s, e) => s + e.total_reserved, 0);

  const spotlightColor = spotlightEvent
    ? getClubColor(spotlightEvent.club.name, spotlightEvent.club.color)
    : "#2BA5C9";

  const headingMeshUrl = useMemo(() => {
    if (typeof document === "undefined") return "";
    return renderHeadingMeshDataUrl(isDark);
  }, [isDark]);

  const galleryItems = useMemo(
    () =>
      famousEvents.map((ev) => {
        const c = getClubColor(ev.club.name, ev.club.color);
        return {
          id: ev.id,
          title: ev.title,
          shortTitle: ev.club.name,
          eyebrow: `${ev.club.name} · ${ev.event_type}`,
          subtitle: `${new Date(ev.starts_at).toLocaleDateString()} · ${ev.venue}`,
          image: getClubLogo(ev.club.name) ?? undefined,
          fit: "contain" as const,
          background: `linear-gradient(145deg, #141A45 0%, ${c} 100%)`,
          href: `/events/${ev.id}`,
          ctaLabel: "View event",
        };
      }),
    [famousEvents],
  );

  return (
    <div className="min-h-screen bg-[#FBF6EC] text-[#0F1B44] dark:bg-[#0B1020] dark:text-[#EAF0FF]">
      <ScrollProgressBar />
      <PublicNavbar />

      {/* Clean warm-cream editorial HERO with floating perforated QR ticket pass */}
      <section
        ref={heroRef}
        className="relative overflow-hidden border-b border-[#E8DFCB]/80 bg-[#FBF6EC] dark:border-[#232C4D] dark:bg-[#0B1020]"
      >
        <EditorialBackdrop variant="hero" />

        <div className="relative z-10 mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-12 lg:gap-10 lg:py-24">
          {/* Left column: Eyebrow, 2-line display headline, CTAs & stats */}
          <div className="space-y-6 lg:col-span-6">
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="inline-flex items-center gap-2 rounded-full border border-[#E8DFCB]/90 bg-white/95 px-4 py-1.5 text-xs font-medium text-[#535D7C] shadow-[0_6px_18px_rgba(15,27,68,0.06)] dark:border-[#232C4D] dark:bg-[#131A33] dark:text-[#98A3C7] dark:shadow-none"
            >
              <span
                className="h-2 w-2 rounded-full bg-[#0A9B7E] dark:bg-[#2DD4B5]"
                aria-hidden="true"
              />
              ESTIN Amizour · Free campus ticketing &amp; QR check-in
            </motion.div>

            <h1 className="font-display text-4xl font-bold leading-[1.06] tracking-[-0.03em] text-[#0F1B44] sm:text-5xl lg:text-[3.7rem] dark:text-[#EAF0FF]">
              <span className="block">
                <WordReveal text="One free pass for" immediate />
              </span>
              <span className="block text-[#0A9B7E] dark:text-[#2DD4B5]">
                <WordReveal text="every ESTIN club." delay={0.16} immediate />
              </span>
            </h1>

            <motion.p
              initial={reduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-lg text-[15px] leading-relaxed text-[#535D7C] sm:text-[17px] dark:text-[#98A3C7]"
            >
              Reserve your seat across ByteCraft, Nexus, SOAI, LDC, and ORIGO. Get a signed QR
              ticket instantly, check in at the door in one scan, and track club budgets in DZD.
            </motion.p>

            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.34, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-wrap items-center gap-3 pt-1"
            >
              <Link
                to="/events"
                className="inline-flex items-center gap-2 rounded-xl bg-[#14205B] px-6 py-3 text-sm font-semibold text-white shadow-[0_10px_24px_rgba(20,32,91,0.2)] transition hover:-translate-y-0.5 hover:bg-[#0F1948] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A9B7E] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBF6EC] dark:bg-[#8FA2FF] dark:text-[#0B1020] dark:shadow-none dark:hover:bg-[#A6B6FF]"
              >
                Browse events
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/clubs"
                className="inline-flex items-center gap-2 rounded-xl border border-[#E8DFCB] bg-white px-6 py-3 text-sm font-semibold text-[#0F1B44] shadow-[0_6px_16px_rgba(15,27,68,0.05)] transition hover:-translate-y-0.5 hover:bg-[#F5EEE0] dark:border-[#232C4D] dark:bg-[#131A33] dark:text-[#EAF0FF] dark:shadow-none dark:hover:bg-[#1C2545]"
              >
                Explore clubs
              </Link>
            </motion.div>

            {/* Hairline divider + clean tabular-nums stats */}
            <div className="grid max-w-md grid-cols-3 gap-6 border-t border-[#E8DFCB] pt-7 dark:border-[#232C4D]">
              <div>
                <div className="font-display text-2xl font-bold tabular-nums text-[#0F1B44] sm:text-3xl dark:text-[#EAF0FF]">
                  <AnimatedCounter value={clubs.length || 5} />
                </div>
                <div className="mt-0.5 text-xs font-medium text-[#535D7C] dark:text-[#98A3C7]">
                  Active clubs
                </div>
              </div>
              <div>
                <div className="font-display text-2xl font-bold tabular-nums text-[#0F1B44] sm:text-3xl dark:text-[#EAF0FF]">
                  <AnimatedCounter value={upcomingEvents.length || 5} />
                </div>
                <div className="mt-0.5 text-xs font-medium text-[#535D7C] dark:text-[#98A3C7]">
                  Upcoming events
                </div>
              </div>
              <div>
                <div className="font-display text-2xl font-bold tabular-nums text-[#0F1B44] sm:text-3xl dark:text-[#EAF0FF]">
                  <AnimatedCounter value={totalReserved || totalSeats} />
                </div>
                <div className="mt-0.5 text-xs font-medium text-[#535D7C] dark:text-[#98A3C7]">
                  Seats reserved
                </div>
              </div>
            </div>
          </div>

          {/* Right column: Floating tilted perforated QR Ticket Pass card */}
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 18, rotate: -1.5, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, rotate: 0, scale: 1 }}
            transition={{ duration: 0.55, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
            style={reduceMotion ? undefined : { y: heroCardY }}
            className="relative flex flex-col items-center lg:col-span-6 lg:items-center"
          >
            <div className="relative w-full max-w-[390px] py-4">
              {/* Subtle organic orbital loop behind ticket card */}
              <svg
                viewBox="0 0 460 320"
                fill="none"
                aria-hidden="true"
                className="pointer-events-none absolute -inset-x-10 top-6 hidden h-[280px] w-[calc(100%+80px)] sm:block"
              >
                <ellipse
                  cx="230"
                  cy="160"
                  rx="212"
                  ry="88"
                  transform="rotate(-22 230 160)"
                  className="stroke-[#BFD5CC] dark:stroke-[#2A3F54]"
                  strokeWidth="1.5"
                />
                <path
                  d="M402 42 C404 50 408 54 416 56 C408 58 404 62 402 70 C400 62 396 58 388 56 C396 54 400 50 402 42 Z"
                  fill="#E5A910"
                />
              </svg>

              {/* Main floating perforated ticket card */}
              <Link
                to={spotlightEvent ? `/events/${spotlightEvent.id}` : "/events"}
                className="ec-ticket-shimmer group relative block overflow-hidden rounded-[22px] border border-[#E8DFCB]/90 bg-white shadow-[0_26px_60px_rgba(15,27,68,0.12)] transition duration-300 sm:-rotate-[1.5deg] sm:hover:rotate-0 sm:hover:-translate-y-1 dark:border-[#2A355C] dark:bg-[#131A33] dark:shadow-[0_28px_64px_rgba(0,0,0,0.45)]"
              >
                {/* Club color header band */}
                <div
                  className="flex items-center justify-between px-5 py-3.5 text-white"
                  style={{ backgroundColor: spotlightColor }}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white p-0.5 shadow-sm">
                      <ClubLogo
                        name={spotlightEvent?.club.name || "LDC"}
                        fallbackColor={spotlightColor}
                        sizeClass="h-7 w-7 rounded-md"
                      />
                    </div>
                    <span className="truncate font-display text-base font-bold tracking-tight">
                      {spotlightEvent?.club.name || "LDC"}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/22 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white backdrop-blur-xs">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Free pass
                  </span>
                </div>

                {/* Ticket body with faint campus watermark */}
                <div className="relative overflow-hidden px-6 pb-5 pt-5">
                  <svg
                    viewBox="0 0 220 120"
                    fill="none"
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-0 right-2 h-24 w-44 opacity-[0.28] dark:opacity-[0.12]"
                  >
                    <rect x="24" y="48" width="136" height="72" rx="2" className="fill-[#E4D6B8] dark:fill-[#4D5F92]" />
                    <rect x="74" y="20" width="36" height="32" className="fill-[#DFCFAF] dark:fill-[#5E73AA]" />
                    <polygon points="70,22 92,8 114,22" className="fill-[#D4C29E] dark:fill-[#6B81BA]" />
                    <rect x="160" y="64" width="52" height="56" rx="2" className="fill-[#E9DEC6] dark:fill-[#415282]" />
                    {[38, 60, 82, 104, 126].map((x) => (
                      <rect
                        key={x}
                        x={x}
                        y="64"
                        width="11"
                        height="20"
                        rx="5.5"
                        className="fill-white dark:fill-[#131A33]"
                        opacity="0.85"
                      />
                    ))}
                  </svg>

                  <p className="relative z-10 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#535D7C] dark:text-[#98A3C7]">
                    Next on campus
                  </p>
                  <h2 className="relative z-10 font-display mt-1.5 text-[22px] font-bold leading-snug text-[#0F1B44] transition-colors group-hover:text-[#14205B] dark:text-[#EAF0FF] dark:group-hover:text-[#8FA2FF]">
                    {spotlightEvent?.title || "LDC Cap Carbon Cultural Trip"}
                  </h2>
                  <div className="relative z-10 mt-3.5 space-y-1.5 text-[13px] text-[#535D7C] dark:text-[#98A3C7]">
                    <div className="flex items-center gap-2">
                      <CalendarDays className="h-4 w-4 shrink-0 text-[#535D7C] dark:text-[#98A3C7]" />
                      <span className="tabular-nums">
                        {spotlightEvent
                          ? new Date(spotlightEvent.starts_at).toLocaleString([], {
                              weekday: "short",
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : "Thu, Dec 24, 09:30 PM"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 shrink-0 text-[#535D7C] dark:text-[#98A3C7]" />
                      <span className="truncate">
                        {spotlightEvent?.venue || "Cap Carbon, Béjaïa"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Perforated dashed seam with circular side notches matching backdrop */}
                <div className="relative flex items-center px-5">
                  <span
                    aria-hidden="true"
                    className="absolute -left-3 h-6 w-6 rounded-full border border-[#E8DFCB] bg-[#FBF6EC] dark:border-[#2A355C] dark:bg-[#0B1020]"
                  />
                  <div className="w-full border-t border-dashed border-[#DED4BE] dark:border-[#2A355C]" />
                  <span
                    aria-hidden="true"
                    className="absolute -right-3 h-6 w-6 rounded-full border border-[#E8DFCB] bg-[#FBF6EC] dark:border-[#2A355C] dark:bg-[#0B1020]"
                  />
                </div>

                {/* QR stub */}
                <div className="flex items-center justify-between gap-4 bg-white px-6 py-5 dark:bg-[#131A33]">
                  <div className="space-y-1.5">
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wide text-[#0A9B7E] dark:text-[#2DD4B5]">
                      <span className="h-2 w-2 rounded-full bg-[#0A9B7E] dark:bg-[#2DD4B5]" />
                      VALID · SINGLE USE
                    </div>
                    <p className="font-mono text-[11px] font-medium text-[#535D7C] dark:text-[#98A3C7]">
                      EC-{String(spotlightEvent?.id || 4804).padStart(4, "0")}-ESTIN
                    </p>
                    <p className="pt-1 text-xs font-semibold text-[#14205B] group-hover:underline dark:text-[#8FA2FF]">
                      Reserve your seat →
                    </p>
                  </div>
                  <div className="shrink-0 rounded-xl border border-[#E8DFCB] bg-white p-2 shadow-sm dark:border-[#232C4D]">
                    <QRCodeSVG
                      value={
                        typeof window !== "undefined"
                          ? `${window.location.origin}/events/${spotlightEvent?.id || 1}`
                          : "https://estin.dz/events"
                      }
                      size={80}
                      level="M"
                      fgColor="#0F1B44"
                    />
                  </div>
                </div>
              </Link>
            </div>

            {/* Quiet official club logo strip tucked gently under the pass */}
            {clubs.length > 0 && (
              <div className="mt-4 flex w-full max-w-[390px] items-center justify-between gap-3 px-2">
                <span className="text-xs font-medium text-[#535D7C] dark:text-[#98A3C7]">
                  Official ESTIN clubs
                </span>
                <div className="flex items-center -space-x-2">
                  {clubs.map((club) => (
                    <Link
                      key={club.id}
                      to={`/clubs/${club.slug}`}
                      title={`View ${club.name} & 3D badge`}
                      className="rounded-full ring-2 ring-[#FBF6EC] transition hover:z-10 hover:scale-110 dark:ring-[#0B1020]"
                    >
                      <ClubLogo
                        name={club.name}
                        fallbackColor={getClubColor(club.name, club.color)}
                        sizeClass="h-8 w-8 rounded-full"
                      />
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        </div>
      </section>

      {/* Live "This week on campus" strip (visible immediately on scroll, never stuck hidden) */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#0B8F78] dark:text-[#2DD4B5]">
              This week on campus
            </p>
            <h2 className="font-display mt-2 text-3xl font-bold tracking-tight">
              Reserve before quotas fill
            </h2>
          </div>
          <Link
            to="/events"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1F2A7A] hover:underline dark:text-[#8FA2FF]"
          >
            View all events
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <FadeContent
          effect="fade"
          duration={0.65}
          stagger={0.07}
          threshold={0.02}
          className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
        >
          {thisWeekEvents.map((ev) => (
            <EventCard key={ev.id} event={ev} />
          ))}
        </FadeContent>
      </section>

      {/* Full-width draggable club showcase (LiquidDrag) */}
      <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <FadeContent effect="focus" duration={0.8} threshold={0.05}>
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0 max-w-2xl flex-1">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#0B8F78] dark:text-[#2DD4B5]">
                Student clubs
              </p>
              {headingMeshUrl ? (
                <MaskedHeading
                  text="Five clubs. One pass."
                  tag="h2"
                  mediaType="image"
                  src={headingMeshUrl}
                  align="left"
                  reveal="rise"
                  trigger="view"
                  duration={0.95}
                  stagger={0.08}
                  drift={16}
                  parallax={18}
                  weight={700}
                  tracking={-0.03}
                  lineHeight={1.08}
                  textScale={0.078}
                  className="font-display mt-2"
                />
              ) : (
                <h2 className="font-display mt-2 text-3xl font-bold tracking-tight">
                  Five clubs. One pass.
                </h2>
              )}
            </div>
            <Link
              to="/clubs"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1F2A7A] hover:underline dark:text-[#8FA2FF]"
            >
              All clubs
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="h-[460px] w-full sm:h-[500px]">
            <LiquidDrag
              items={clubItems}
              initialIndex={0}
              duration={0.85}
              dragSensitivity={1}
              distortion={1}
              dispersion={1}
              shine={1}
              titleSize={0.95}
              imageSize={0.92}
              rotateImages={false}
              fontFamily='"Space Grotesk", Inter, system-ui, sans-serif'
              fontWeight={700}
              maxDpr={2}
              draggable
              keyboard
              showArrows
              loop
            />
          </div>
        </FadeContent>
      </section>

      {/* Signature editions interactive AccordionGallery */}
      <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#0B8F78] dark:text-[#2DD4B5]">
              Signature editions
            </p>
            <h2 className="font-display mt-2 text-3xl font-bold tracking-tight">
              Famous campus events
            </h2>
          </div>
          <Link
            to="/events"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1F2A7A] hover:underline dark:text-[#8FA2FF]"
          >
            Browse full schedule
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <AccordionGallery
          items={galleryItems}
          orientation="horizontal"
          defaultIndex={0}
          height={410}
          gap={12}
          radius={18}
          showIndex
        />
      </section>

      {/* Pinned Scroll Scene: How it works */}
      <HowItWorksSection />

      {/* Open to everyone (with interactive FolderFloat) */}
      <FadeContent effect="fade" duration={0.7} threshold={0.05}>
        <OpenToEveryoneSection />
      </FadeContent>

      {/* Scan to join (with StarBorder CTA) */}
      <FadeContent effect="fade" duration={0.7} threshold={0.05}>
        <ScanToJoinSection />
      </FadeContent>

      <SiteFooter />
    </div>
  );
}
