import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { QRCodeSVG } from "qrcode.react";
import { ArrowRight } from "lucide-react";
import { StarBorder } from "../StarBorder";

export function ScanToJoinSection() {
  const reduceMotion = useReducedMotion();
  const joinUrl =
    typeof window !== "undefined" ? `${window.location.origin}/events` : "https://estin.dz/events";

  return (
    <section className="mx-auto max-w-6xl px-4 pb-8 sm:px-6 sm:pb-20">
      <div className="grid items-center gap-6 rounded-[20px] bg-[#14205B] p-5 text-white shadow-[0_22px_54px_rgba(20,32,91,0.18)] sm:gap-10 sm:p-12 md:grid-cols-12 dark:border dark:border-[#232C4D] dark:bg-[#131A33] dark:shadow-none">
        <div className="space-y-3 sm:space-y-4 md:col-span-7">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-[#2DD4B5] sm:text-xs">
            Scan to join
          </p>
          <h2 className="font-display text-xl font-bold tracking-tight sm:text-4xl">
            Point your phone camera and reserve your next campus event
          </h2>
          <p className="max-w-lg text-sm leading-relaxed text-white/80 sm:text-base">
            This public QR links straight to the upcoming events schedule. It contains no secret and
            is separate from your personal signed entrance pass.
          </p>
          <div className="flex flex-col gap-2.5 pt-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
            <StarBorder
              as={Link}
              to="/events"
              color="#2DD4B5"
              trailColor="#14B8A0"
              backgroundColor="#14B8A0"
              textColor="#0B1020"
              borderColor="rgba(255,255,255,0.2)"
              radius={12}
              thickness={1.5}
              duration={4.5}
              trailLength={0.3}
              glow={0.55}
              hover="brighten"
              theme="dark"
              className="w-full justify-center px-6 py-3 text-sm font-semibold transition hover:bg-[#10A38E] sm:w-auto"
            >
              Browse events
              <ArrowRight className="h-4 w-4" />
            </StarBorder>
            <Link
              to="/clubs"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/25 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10 sm:w-auto"
            >
              Meet the clubs
            </Link>
          </div>
        </div>

        <div className="hidden justify-center sm:flex md:col-span-5">
          <div className="relative overflow-hidden rounded-2xl bg-white p-5 shadow-lg">
            <QRCodeSVG
              value={joinUrl}
              size={184}
              level="M"
              includeMargin={false}
              fgColor="#141A45"
            />
            {!reduceMotion && (
              <motion.div
                aria-hidden="true"
                animate={{ y: ["-10%", "112%"] }}
                transition={{
                  duration: 1.8,
                  repeat: Infinity,
                  repeatDelay: 1.2,
                  ease: "easeInOut",
                }}
                className="pointer-events-none absolute inset-x-3 top-2 h-0.5 bg-[#14B8A0]"
              />
            )}
            <p className="mt-3 text-center font-mono text-[11px] font-semibold text-[#5D6485]">
              eventcheck / events
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
