import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ChevronDown } from "lucide-react";
import { AccordionGallery } from "../components/AccordionGallery";
import { ClubLogo } from "../components/ClubBadge";
import { EditorialBackdrop } from "../components/EditorialBackdrop";
import { FadeContent } from "../components/FadeContent";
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
  const [clubs, setClubs] = useState<Club[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);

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

  const galleryItems = useMemo(
    () =>
      clubs.flatMap((club) => {
        const cover = getClubContent(club.slug)?.gallery?.[0];
        if (!cover) return [];
        return [
          {
            id: club.slug,
            title: club.name,
            shortTitle: club.name,
            eyebrow: "ESTIN Club",
            subtitle: cover.caption,
            image: cover.src,
            fit: "cover" as const,
            background: getClubColor(club.name, club.color),
            href: `/clubs/${club.slug}`,
            ctaLabel: "View club",
          },
        ];
      }),
    [clubs],
  );

  const headingMeshUrl = useMemo(() => {
    if (typeof document === "undefined") return "";
    return renderHeadingMeshDataUrl(isDark);
  }, [isDark]);

  return (
    <div className="min-h-screen overflow-x-clip bg-[#FBF6EC] text-[#0F1B44] dark:bg-[#0B1020] dark:text-[#EAF0FF]">
      <ScrollProgressBar />
      <PublicNavbar />

      {/* Clean warm-cream editorial HERO */}
      <section className="relative flex min-h-[calc(100svh-57px)] flex-col justify-center overflow-hidden border-b border-[#E8DFCB]/80 bg-[#FBF6EC] sm:min-h-[calc(100svh-65px)] dark:border-[#232C4D] dark:bg-[#0B1020]">
        <EditorialBackdrop variant="hero" />

        <div className="relative z-10 mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-16 lg:py-20">
          <div className="max-w-2xl min-w-0 space-y-4 sm:space-y-6">
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="inline-flex max-w-full items-start gap-2 rounded-2xl border border-[#E8DFCB]/90 bg-white/95 px-3 py-1.5 text-left text-[11px] font-medium leading-snug text-[#535D7C] shadow-[0_6px_18px_rgba(15,27,68,0.06)] sm:items-center sm:rounded-full sm:px-4 sm:py-1.5 sm:text-xs dark:border-[#232C4D] dark:bg-[#131A33] dark:text-[#98A3C7] dark:shadow-none"
            >
              <span
                className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#0A9B7E] sm:mt-0 dark:bg-[#2DD4B5]"
                aria-hidden="true"
              />
              <span className="min-w-0">ESTIN Amizour · 100% free student events</span>
            </motion.div>

            <h1 className="font-display break-words text-[1.85rem] font-bold leading-[1.08] tracking-[-0.03em] text-[#0F1B44] min-[400px]:text-[2.15rem] sm:text-5xl sm:leading-[1.06] lg:text-[3.7rem] dark:text-[#EAF0FF]">
              <span className="block">
                <WordReveal text="One pass." immediate />
              </span>
              <span className="hero-animated-text block">
                <WordReveal text="Every club. Every event." delay={0.16} immediate />
              </span>
            </h1>

            <motion.p
              initial={reduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-lg text-sm leading-relaxed text-[#535D7C] sm:text-[17px] dark:text-[#98A3C7]"
            >
              Hackathons, CTFs, datathons, hikes, trips and cultural nights — reserve your seat in
              seconds, get a signed QR ticket, and walk straight in. No fees, no queues, no FOMO.
            </motion.p>

            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.34, ease: [0.16, 1, 0.3, 1] }}
              className="grid w-full grid-cols-2 gap-2.5 pt-0.5 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:gap-3 sm:pt-1"
            >
              <Link
                to="/events"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#14205B] px-3 py-3 text-sm font-semibold text-white shadow-[0_10px_24px_rgba(20,32,91,0.2)] transition hover:-translate-y-0.5 hover:bg-[#0F1948] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A9B7E] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBF6EC] sm:gap-2 sm:px-6 sm:py-3 dark:bg-[#8FA2FF] dark:text-[#0B1020] dark:shadow-none dark:hover:bg-[#A6B6FF]"
              >
                Find your event
                <ArrowRight className="h-4 w-4 shrink-0" />
              </Link>
              <Link
                to="/clubs"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E8DFCB] bg-white px-3 py-3 text-sm font-semibold text-[#0F1B44] shadow-[0_6px_16px_rgba(15,27,68,0.05)] transition hover:-translate-y-0.5 hover:bg-[#F5EEE0] sm:gap-2 sm:px-6 sm:py-3 dark:border-[#232C4D] dark:bg-[#131A33] dark:text-[#EAF0FF] dark:shadow-none dark:hover:bg-[#1C2545]"
              >
                Meet the clubs
              </Link>
            </motion.div>

            {clubs.length > 0 && (
              <motion.div
                initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.44, ease: [0.16, 1, 0.3, 1] }}
                className="flex flex-wrap items-center gap-3 pt-2"
              >
                <div className="flex shrink-0 items-center -space-x-2">
                  {[...clubs]
                    .sort((a, b) => a.name.localeCompare(b.name))
                    .map((club, idx) => (
                      <motion.span
                        key={club.id}
                        animate={reduceMotion ? undefined : { y: [0, -3, 0] }}
                        transition={{
                          duration: 2.4,
                          repeat: Infinity,
                          delay: idx * 0.35,
                          ease: "easeInOut",
                        }}
                        className="shrink-0"
                      >
                        <Link
                          to={`/clubs/${club.slug}`}
                          title={`View ${club.name} & 3D badge`}
                          className="block rounded-full ring-2 ring-[#FBF6EC] transition hover:z-10 hover:scale-110 dark:ring-[#0B1020]"
                        >
                          <ClubLogo
                            name={club.name}
                            fallbackColor={getClubColor(club.name, club.color)}
                            sizeClass="h-7 w-7 rounded-full sm:h-8 sm:w-8"
                          />
                        </Link>
                      </motion.span>
                    ))}
                </div>
                <span className="text-xs font-medium text-[#535D7C] dark:text-[#98A3C7]">
                  Six official ESTIN student clubs
                </span>
              </motion.div>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            document
              .getElementById("student-clubs")
              ?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" })
          }
          aria-label="Scroll to student clubs"
          className="absolute bottom-5 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-1 text-[11px] font-semibold uppercase tracking-widest text-[#535D7C] transition hover:text-[#0A9B7E] dark:text-[#98A3C7] dark:hover:text-[#2DD4B5]"
        >
          <span className="hidden sm:inline">Student clubs</span>
          <motion.span
            animate={reduceMotion ? undefined : { y: [0, 6, 0] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
          >
            <ChevronDown className="h-4 w-4" />
          </motion.span>
        </button>
      </section>

      {/* Full-width draggable club showcase (LiquidDrag) */}
      <section
        id="student-clubs"
        className="mx-auto max-w-6xl scroll-mt-20 px-4 pb-10 pt-10 sm:px-6 sm:pb-20 sm:pt-16"
      >
        <FadeContent effect="focus" duration={0.8} threshold={0.05}>
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3 sm:mb-8 sm:gap-4">
            <div className="min-w-0 max-w-2xl flex-1">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#0A9B7E] dark:text-[#2DD4B5]">
                Student clubs
              </p>
              {headingMeshUrl ? (
                <MaskedHeading
                  text="Six clubs. One pass."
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
                  Six clubs. One pass.
                </h2>
              )}
            </div>
            <Link
              to="/clubs"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#14205B] hover:underline dark:text-[#8FA2FF]"
            >
              All clubs
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="h-[340px] w-full sm:h-[460px] lg:h-[500px]">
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

      {/* Clubs in pictures (AccordionGallery) */}
      {galleryItems.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pb-10 sm:px-6 sm:pb-20">
          <FadeContent effect="fade" duration={0.7} threshold={0.05}>
            <div className="mb-4 sm:mb-8">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#0A9B7E] dark:text-[#2DD4B5]">
                In pictures
              </p>
              <h2 className="font-display mt-2 text-3xl font-bold tracking-tight">
                Clubs in pictures
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#535D7C] dark:text-[#98A3C7]">
                Hover or tap a club to see it in action — from hackathons and hiking to clean-ups
                and cultural nights.
              </p>
            </div>
            <AccordionGallery items={galleryItems} height={440} radius={16} />
          </FadeContent>
        </section>
      )}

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
