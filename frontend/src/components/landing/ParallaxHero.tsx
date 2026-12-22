import { useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowRight, ChevronDown } from "lucide-react";
import { PRODUCT_SHORT, PRODUCT_SUBTITLE } from "../../theme/colors";

interface ParallaxHeroProps {
  onExploreClick: () => void;
}

/**
 * Calm sticky parallax hero using the softly darkened campus-night photo.
 * Only animates transform and opacity for 60fps performance.
 */
export function ParallaxHero({ onExploreClick }: ParallaxHeroProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const reduceMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end start"],
  });

  const buildingScale = useTransform(scrollYProgress, [0, 1], reduceMotion ? [1, 1] : [1, 1.08]);
  const titleOpacity = useTransform(scrollYProgress, [0, 0.7], [1, 0.15]);
  const titleY = useTransform(scrollYProgress, [0, 1], reduceMotion ? [0, 0] : [0, -36]);

  return (
    <div ref={containerRef} className="relative h-[115vh] w-full">
      <div className="sticky top-0 flex h-[calc(100vh-56px)] w-full items-center justify-center overflow-hidden bg-[#0B1324]">
        <motion.div
          style={{ scale: buildingScale }}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 will-change-transform"
        >
          <img
            src="/branding/campus-night.jpg"
            alt=""
            className="hidden h-full w-full object-cover object-bottom opacity-50 md:block"
          />
          <img
            src="/branding/campus-night-mobile.jpg"
            alt=""
            className="block h-full w-full object-cover object-bottom opacity-50 md:hidden"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0B1324]/80 via-[#0B1324]/50 to-[#0B1324]" />
        </motion.div>

        <motion.div
          style={{ opacity: titleOpacity, y: titleY }}
          className="relative z-10 mx-auto max-w-3xl px-5 text-center will-change-transform"
        >
          <span className="inline-block rounded-full border border-blue-400/30 bg-[#111C33]/80 px-4 py-1 text-xs font-semibold text-blue-200 backdrop-blur-sm">
            5 ESTIN Clubs · Free Student Event Passes
          </span>

          <h1 className="font-display mt-5 text-5xl font-bold tracking-tight text-white sm:text-7xl">
            {PRODUCT_SHORT}
          </h1>
          <p className="mt-2 text-sm font-semibold uppercase tracking-[0.24em] text-blue-300 sm:text-base">
            {PRODUCT_SUBTITLE}
          </p>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-slate-200 sm:text-base">
            Discover hackathons, CTFs, datathons, cultural nights, trips, and hikes across
            ESTIN&apos;s six student clubs — reserve your free QR pass in seconds.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onExploreClick}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1D4ED8] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#2563EB]"
            >
              Explore Clubs
              <ChevronDown className="h-4 w-4" />
            </button>
            <Link
              to="/events"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-[#111C33]/80 px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Browse Events
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
