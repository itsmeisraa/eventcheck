import React, { useEffect } from "react";
import Lenis from "lenis";
import { useReducedMotion } from "framer-motion";
import { ChevronDown, ArrowRight } from "lucide-react";
import { ClubStorySection } from "../components/landing/ClubStorySection";
import { HowItWorksSection } from "../components/landing/HowItWorksSection";
import { OpenToEveryoneSection } from "../components/landing/OpenToEveryoneSection";
import { ScanToJoinSection } from "../components/landing/ScanToJoinSection";
import { EstinLogo } from "../components/EstinLogo";
import { PublicNavbar } from "../components/PublicNavbar";
import { Link } from "react-router-dom";
import { listClubs, listEvents } from "../services/eventsApi";
import type { Club, EventItem } from "../types/api";

export function LandingPage() {
  const firstClubRef = React.useRef<HTMLDivElement | null>(null);
  const reduceMotion = useReducedMotion();

  const [clubs, setClubs] = React.useState<Club[]>([]);
  const [events, setEvents] = React.useState<EventItem[]>([]);

  useEffect(() => {
    if (reduceMotion) return;
    const lenis = new Lenis({
      duration: 1.05,
      smoothWheel: true,
    });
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
      .then(([clubsData, eventsData]) => {
        setClubs(clubsData);
        setEvents(eventsData);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen">
      <PublicNavbar />

      <header className="hero-section relative pt-24 pb-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="hero-bg absolute inset-0 w-full h-full" />
        <div className="dark:hero-bg absolute inset-0 w-full h-full" />
        <div className="absolute inset-0 bg-black/28 dark:bg-white/12 transition-opacity" />
        <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-b from-[#1D4ED8] dark:bg-[#3B82F6] opacity-50" />
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-12">
          <div className="flex items-center gap-2">
            <svg
              className="h-8 w-9 text-[#1D4ED8] dark:text-[#3B82F6]"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            ></svg>
            <div className="text-sm font-medium tracking-wider text-slate-900 dark:text-white">
              EventTracker
            </div>
          </div>
          <EstinLogo sizeClass="h-8 w-8" />
        </div>
        <div className="text-center sm:text-left mb-12">
          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-slate-900 dark:text-white">
            Your Campus.&nbsp;Your&nbsp;Events.&nbsp;Your&nbsp;Community.
          </h1>
          <p className="mt-4 text-lg text-slate-600 dark:text-slate-300 max-w-2xl sm:max-w-2xl mx-auto">
            Discover free ESTIN club events, explore your student clubs, and reserve your signed QR
            pass in seconds. Your gateway to campus life.
          </p>
        </div>
        <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center">
          <button
            onClick={() =>
              firstClubRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
            }
            className="inline-flex items-center gap-2 rounded-xl bg-[#1D4ED8] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#2563EB]"
          >
            <ChevronDown className="h-4 w-4" /> Explore Clubs
          </button>
          <Link
            to="/events"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-[#111C33]/80 px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            <ArrowRight className="h-4 w-4" /> Browse Events
          </Link>
        </div>
      </header>

      {clubs.length > 0 ? <ClubStorySection club={clubs[0]} events={events} index={0} /> : null}
      <HowItWorksSection />
      <OpenToEveryoneSection />
      <ScanToJoinSection />
    </div>
  );
}
