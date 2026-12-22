import { ChevronDown } from "lucide-react";

interface LandingHeroProps {
  onExploreClick: () => void;
  isLoading?: boolean;
}

/**
 * Full-bleed responsive hero using the exact mobile & PC ESTIN EventTracker visuals,
 * overlaid with rotating HUD rings and a smooth scroll-down cue.
 */
export function LandingHero({ onExploreClick, isLoading = false }: LandingHeroProps) {
  return (
    <section className="relative overflow-hidden rounded-3xl border border-cyan-400/35 bg-[#07111e] shadow-[0_0_55px_-16px_rgba(34,211,238,0.4)]">
      {/* Mobile Visual (< md) */}
      <img
        src="/assets/splash-mobile.jpg"
        alt="ESTIN EventTracker Mobile"
        className="block h-[460px] w-full object-cover object-center md:hidden"
      />

      {/* Desktop / PC Visual (>= md) */}
      <img
        src="/assets/splash-desktop.jpg"
        alt="ESTIN EventTracker Desktop"
        className="hidden h-[430px] w-full object-cover object-center md:block lg:h-[490px]"
      />

      {/* Subtle dark vignette at bottom for clean scroll-cue contrast */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060f1d]/90 via-transparent to-[#060f1d]/20"
      />

      {/* Animated rotating HUD reticle rings aligned over the central loading dial */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center pb-14 md:pb-24"
      >
        <div className="relative flex h-44 w-44 items-center justify-center sm:h-52 sm:w-52">
          <div className="absolute inset-0 rounded-full border border-dashed border-cyan-300/45 animate-spin-slow" />
          <div className="absolute inset-3 rounded-full border border-cyan-400/35 animate-spin-reverse" />
          {isLoading && (
            <div className="absolute -bottom-8 rounded-full border border-cyan-400/40 bg-[#07111e]/85 px-3 py-1 text-[11px] font-bold tracking-wider text-cyan-300 backdrop-blur-md animate-pulse">
              SYNCHRONIZING SCHEDULES...
            </div>
          )}
        </div>
      </div>

      {/* Scroll-down CTA button */}
      <div className="absolute inset-x-0 bottom-4 flex justify-center">
        <button
          type="button"
          onClick={onExploreClick}
          className="group inline-flex items-center gap-2 rounded-full border border-cyan-400/50 bg-[#07111e]/80 px-5 py-2 text-xs font-bold uppercase tracking-wider text-cyan-200 shadow-[0_0_24px_-4px_rgba(34,211,238,0.55)] backdrop-blur-md transition hover:border-cyan-300 hover:bg-cyan-500/20 hover:text-white"
        >
          <span>Scroll down to explore events</span>
          <ChevronDown className="h-4 w-4 animate-bounce text-cyan-300" />
        </button>
      </div>
    </section>
  );
}
