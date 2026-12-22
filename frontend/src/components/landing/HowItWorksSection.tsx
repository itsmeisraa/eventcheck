import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { QrCode, ScanLine, Ticket } from "lucide-react";

const STEPS = [
  {
    number: "01",
    title: "Reserve one free seat",
    body: "Pick an upcoming club event and category (Participant, Member, or Staff). The server guarantees quota limits and prevents duplicate tickets.",
    icon: Ticket,
  },
  {
    number: "02",
    title: "Receive your QR pass",
    body: "Your signed digital pass appears instantly in My Tickets with a unique serial, calendar export, image download, and subtle scan animation.",
    icon: QrCode,
  },
  {
    number: "03",
    title: "Scan once at the door",
    body: "Organizers validate your pass with the built-in scanner. First scan checks you in; any repeat attempt shows the original check-in time.",
    icon: ScanLine,
  },
];

// Stylized QR finder grid coordinates for the self-drawing SVG illustration
const QR_CELLS = [
  [0, 0],
  [1, 0],
  [2, 0],
  [0, 1],
  [2, 1],
  [0, 2],
  [1, 2],
  [2, 2],
  [4, 0],
  [5, 0],
  [6, 0],
  [4, 1],
  [6, 1],
  [4, 2],
  [5, 2],
  [6, 2],
  [0, 4],
  [1, 4],
  [2, 4],
  [0, 5],
  [2, 5],
  [0, 6],
  [1, 6],
  [2, 6],
  [4, 4],
  [6, 4],
  [5, 5],
  [4, 6],
  [6, 6],
  [3, 1],
  [3, 3],
  [1, 3],
  [5, 3],
  [3, 5],
];

/**
 * Pinned scroll scene ("How it works"):
 * Sticky right-side QR illustration draws itself progressively as the user scrolls
 * through the three steps on desktop; stacks cleanly on mobile and reduced motion.
 */
export function HowItWorksSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"],
  });

  const checkProgress = useTransform(scrollYProgress, [0.55, 0.92], [0, 1]);
  const scanY = useTransform(scrollYProgress, [0.45, 0.9], [0, 180]);

  return (
    <section
      ref={sectionRef}
      id="how-it-works"
      className="relative border-y border-[#E8DFCB]/85 bg-white py-10 sm:py-20 dark:border-[#232C4D] dark:bg-[#131A33]"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-[#0A9B7E] sm:text-xs dark:text-[#2DD4B5]">
            How it works
          </p>
          <h2 className="font-display mt-1.5 text-2xl font-bold tracking-tight text-[#0F1B44] sm:mt-2 sm:text-4xl dark:text-[#EAF0FF]">
            From seat reservation to door check-in in three steps
          </h2>
        </div>

        <div className="mt-7 grid gap-8 sm:mt-14 lg:grid-cols-12 lg:items-start lg:gap-12">
          {/* Left: Scroll steps */}
          <div className="space-y-5 sm:space-y-10 lg:col-span-6 lg:space-y-24 lg:py-8">
            {STEPS.map((step, idx) => {
              const Icon = step.icon;
              return (
                <motion.div
                  key={step.number}
                  initial={reduceMotion ? false : { opacity: 0.35, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: false, amount: 0.55 }}
                  transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                  className="flex gap-5"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FBF6EC] text-[#14205B] shadow-sm dark:bg-[#0B1020] dark:text-[#8FA2FF]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="space-y-2">
                    <div className="font-mono text-xs font-semibold text-[#0A9B7E] dark:text-[#2DD4B5]">
                      Step {step.number}
                    </div>
                    <h3 className="font-display text-xl font-bold text-[#0F1B44] dark:text-[#EAF0FF]">
                      {step.title}
                    </h3>
                    <p className="max-w-md text-sm leading-relaxed text-[#535D7C] dark:text-[#98A3C7]">
                      {step.body}
                    </p>
                    {idx < STEPS.length - 1 && (
                      <div className="pt-4 border-b border-[#E8DFCB]/70 dark:border-[#232C4D]" />
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Right: Pinned self-drawing QR card (hidden on mobile to keep page concise) */}
          <div className="hidden lg:sticky lg:top-24 lg:col-span-6 lg:block">
            <div className="mx-auto flex max-w-md flex-col items-center rounded-[20px] border border-[#E8DFCB]/90 bg-[#FBF6EC] p-8 shadow-[0_14px_38px_rgba(15,27,68,0.06)] dark:border-[#232C4D] dark:bg-[#0B1020]">
              <div className="relative flex h-64 w-64 items-center justify-center rounded-2xl bg-white p-5 shadow-sm ring-1 ring-[#E8DFCB] dark:ring-[#232C4D]">
                <svg
                  viewBox="0 0 7 7"
                  className="h-full w-full"
                  aria-label="Animated QR pass diagram"
                >
                  {QR_CELLS.map(([x, y], i) => {
                    const isCheckCorner = x >= 4 && y >= 4;
                    return (
                      <motion.rect
                        key={`${x}-${y}`}
                        x={x + 0.08}
                        y={y + 0.08}
                        width={0.84}
                        height={0.84}
                        rx={0.14}
                        fill={isCheckCorner ? "#14B8A0" : "#141A45"}
                        initial={reduceMotion ? false : { opacity: 0, scale: 0.4 }}
                        whileInView={{ opacity: 1, scale: 1 }}
                        viewport={{ once: true, amount: 0.3 }}
                        transition={{
                          duration: 0.28,
                          delay: reduceMotion ? 0 : i * 0.018,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                      />
                    );
                  })}
                </svg>

                {!reduceMotion && (
                  <motion.div
                    style={{ y: scanY }}
                    className="pointer-events-none absolute inset-x-4 top-6 h-0.5 bg-[#14B8A0]"
                  />
                )}
              </div>

              <motion.div
                style={reduceMotion ? undefined : { opacity: checkProgress }}
                className="mt-5 flex items-center gap-2 text-sm font-semibold text-[#0B8F78] dark:text-[#2DD4B5]"
              >
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#14B8A0] text-[#0B1020]">
                  ✓
                </span>
                Verified at entrance · single use
              </motion.div>
              <p className="mt-2 text-center text-xs text-[#5D6485] dark:text-[#98A3C7]">
                Ticket signatures are verified server-side before marking check-in.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
