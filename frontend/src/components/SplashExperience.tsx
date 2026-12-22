import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Loader2, Server } from "lucide-react";
import { getClubColor, PRODUCT_SHORT, PRODUCT_SUBTITLE } from "../theme/colors";
import { ClubLogo } from "./ClubBadge";
import { EstinLogo } from "./EstinLogo";

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "http://localhost:8000").replace(
  /\/+$/,
  "",
);

const ALL_CLUBS = ["ByteCraft", "Nexus", "SOAI", "LDC", "ORIGO"] as const;

interface SplashExperienceProps {
  onEntered: () => void;
}

export function SplashExperience({ onEntered }: SplashExperienceProps) {
  const reduceMotion = useReducedMotion();
  const [progress, setProgress] = useState(25);
  const [serverReady, setServerReady] = useState(false);
  const [wakingSlow, setWakingSlow] = useState(false);
  const [zooming, setZooming] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const startTime = Date.now();

    const slowTimer = window.setTimeout(() => {
      if (!cancelled) setWakingSlow(true);
    }, 2200);

    const progressTimer = window.setInterval(() => {
      setProgress((prev) => (prev >= 92 ? prev : prev + 8));
    }, 300);

    async function pollHealth() {
      while (!cancelled) {
        try {
          const res = await fetch(`${API_BASE_URL}/health`, { method: "GET" });
          if (res.ok) {
            const elapsed = Date.now() - startTime;
            const waitMin = Math.max(0, 650 - elapsed);
            window.setTimeout(() => {
              if (!cancelled) {
                setProgress(100);
                setServerReady(true);
                setWakingSlow(false);
              }
            }, waitMin);
            return;
          }
        } catch {
          // retry
        }
        await new Promise((r) => window.setTimeout(r, 1800));
        if (Date.now() - startTime > 9000 && !cancelled) {
          setProgress(100);
          setServerReady(true);
        }
      }
    }

    void pollHealth();
    return () => {
      cancelled = true;
      window.clearTimeout(slowTimer);
      window.clearInterval(progressTimer);
    };
  }, []);

  const handleEnter = () => {
    if (zooming) return;
    setZooming(true);
    window.setTimeout(onEntered, reduceMotion ? 100 : 480);
  };

  return (
    <motion.div
      initial={{ opacity: 1 }}
      animate={
        zooming
          ? reduceMotion
            ? { opacity: 0 }
            : { opacity: 0, scale: 1.12 }
          : { opacity: 1, scale: 1 }
      }
      transition={{ duration: reduceMotion ? 0.12 : 0.48, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-between overflow-hidden bg-[#0B1324] px-4 py-10 text-white"
    >
      {/* Clean Campus-night backdrop (desktop vs mobile, no baked-in UI mockup) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <img
          src="/branding/campus-night.jpg"
          alt=""
          className="hidden h-full w-full object-cover object-bottom opacity-40 md:block"
        />
        <img
          src="/branding/campus-night-mobile.jpg"
          alt=""
          className="block h-full w-full object-cover object-bottom opacity-40 md:hidden"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0B1324]/85 via-[#0B1324]/65 to-[#0B1324]" />
      </div>

      {/* Header */}
      <div className="relative z-10 flex flex-col items-center text-center">
        <EstinLogo sizeClass="h-12 w-12" />
        <h1 className="font-display mt-3 text-3xl font-bold tracking-tight sm:text-5xl">
          {PRODUCT_SHORT}
        </h1>
        <p className="mt-1 text-xs font-semibold uppercase tracking-[0.24em] text-blue-300">
          {PRODUCT_SUBTITLE}
        </p>
      </div>

      {/* Central Loading / Enter Ring */}
      <div className="relative z-10 flex flex-col items-center gap-6">
        <div className="flex h-44 w-44 flex-col items-center justify-center rounded-full border border-slate-700 bg-[#111C33]/90 p-5 text-center shadow-lg backdrop-blur-md">
          {!serverReady ? (
            <>
              <Loader2 className="h-6 w-6 animate-spin text-blue-400" />
              <span className="mt-2.5 text-xs font-semibold text-slate-200">Loading events...</span>
              <div className="mt-2.5 h-1.5 w-24 overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-[#3B82F6] transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </>
          ) : (
            <>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                Ready
              </span>
              <button
                type="button"
                onClick={handleEnter}
                className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-[#1D4ED8] px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#2563EB]"
              >
                Enter
                <ArrowRight className="h-4 w-4" />
              </button>
            </>
          )}
        </div>

        {/* 5 Club Badges */}
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {ALL_CLUBS.map((name) => {
            const color = getClubColor(name);
            return (
              <div
                key={name}
                className="flex items-center gap-2 rounded-full border border-slate-700/80 bg-[#111C33]/85 px-3 py-1.5"
              >
                <ClubLogo name={name} fallbackColor={color} sizeClass="h-5 w-5 rounded-full" />
                <span className="text-xs font-semibold text-slate-200">{name}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Cold-start footer */}
      <div className="relative z-10 h-8 text-center">
        {wakingSlow && !serverReady ? (
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-[#111C33]/90 px-4 py-1.5 text-xs text-slate-200">
            <Server className="h-3.5 w-3.5 text-blue-400" />
            Waking up the server... about 30 seconds
          </div>
        ) : (
          <p className="text-xs text-slate-400">Free campus events &amp; club passes at ESTIN</p>
        )}
      </div>
    </motion.div>
  );
}
