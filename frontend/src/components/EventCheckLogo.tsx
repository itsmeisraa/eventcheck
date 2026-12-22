import { motion, useReducedMotion } from "framer-motion";
import { ESTIN_LOGO, EVENTCHECK_LOGO, PRODUCT_NAME } from "../theme/colors";

interface EventCheckLogoProps {
  sizeClass?: string;
}

/** Static EventCheck mark using the brand SVG asset. */
export function EventCheckLogo({ sizeClass = "h-9 w-9" }: EventCheckLogoProps) {
  return (
    <img
      src={EVENTCHECK_LOGO}
      alt="EventCheck logo"
      className={`shrink-0 rounded-[10px] object-contain ${sizeClass}`}
    />
  );
}

/** EventCheck + ESTIN logo lockup keeping ESTIN in its original colors (never recolored). */
export function BrandLockup({
  showSubtitle = false,
  compact = false,
  onDark = false,
  size,
}: {
  showSubtitle?: boolean;
  compact?: boolean;
  onDark?: boolean;
  size?: number;
}) {
  const sizeClass = size ? undefined : compact ? "h-8 w-8" : "h-9 w-9";
  return (
    <div
      className={`flex min-w-0 items-center whitespace-nowrap ${compact ? "gap-2 sm:gap-2.5" : "gap-2.5"}`}
    >
      {size ? (
        <img
          src={EVENTCHECK_LOGO}
          alt="EventCheck logo"
          style={{ width: size, height: size }}
          className="shrink-0 rounded-[10px] object-contain"
        />
      ) : (
        <EventCheckLogo sizeClass={sizeClass} />
      )}
      <div className="flex flex-col leading-none">
        <span
          className={`font-display font-bold tracking-tight ${
            compact ? "text-sm" : "text-[15px]"
          } ${onDark ? "text-white" : "text-[#141A45] dark:text-[#EAF0FF]"}`}
        >
          {PRODUCT_NAME}
        </span>
        {showSubtitle && (
          <span
            className={`mt-1 text-[11px] font-medium ${
              compact ? "hidden sm:block" : "block"
            } ${onDark ? "text-white/75" : "text-[#5D6485] dark:text-[#98A3C7]"}`}
          >
            for ESTIN
          </span>
        )}
      </div>
      <span
        aria-hidden="true"
        className={`h-5 w-px shrink-0 ${
          compact ? "hidden sm:block" : "block"
        } ${onDark ? "bg-white/25" : "bg-[#E8DFCB] dark:bg-[#232C4D]"}`}
      />
      <img
        src={ESTIN_LOGO}
        alt="ESTIN logo"
        className={`shrink-0 rounded-lg bg-white p-0.5 object-contain ${
          compact ? "hidden h-7 w-7 sm:block" : "h-8 w-8"
        }`}
      />
    </div>
  );
}

/** Animated SVG logo where the three QR finder squares assemble, then the teal check pops in. */
export function AnimatedEventCheckMark({ size = 84 }: { size?: number }) {
  const reduceMotion = useReducedMotion();

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      fill="none"
      role="img"
      aria-label="EventCheck"
    >
      <motion.rect
        width="64"
        height="64"
        rx="16"
        fill="#1F2A7A"
        initial={reduceMotion ? false : { scale: 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      />
      {/* Top-left QR square */}
      <motion.g
        initial={reduceMotion ? false : { opacity: 0, x: -6, y: -6 }}
        animate={{ opacity: 1, x: 0, y: 0 }}
        transition={{ duration: 0.35, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
      >
        <rect x="12" y="12" width="16" height="16" rx="3.5" stroke="#FFFFFF" strokeWidth="3.2" />
        <rect x="17" y="17" width="6" height="6" rx="1.2" fill="#14B8A0" />
      </motion.g>
      {/* Top-right QR square */}
      <motion.g
        initial={reduceMotion ? false : { opacity: 0, x: 6, y: -6 }}
        animate={{ opacity: 1, x: 0, y: 0 }}
        transition={{ duration: 0.35, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
      >
        <rect x="36" y="12" width="16" height="16" rx="3.5" stroke="#FFFFFF" strokeWidth="3.2" />
        <rect x="41" y="17" width="6" height="6" rx="1.2" fill="#FFFFFF" />
      </motion.g>
      {/* Bottom-left QR square */}
      <motion.g
        initial={reduceMotion ? false : { opacity: 0, x: -6, y: 6 }}
        animate={{ opacity: 1, x: 0, y: 0 }}
        transition={{ duration: 0.35, delay: 0.26, ease: [0.16, 1, 0.3, 1] }}
      >
        <rect x="12" y="36" width="16" height="16" rx="3.5" stroke="#FFFFFF" strokeWidth="3.2" />
        <rect x="17" y="41" width="6" height="6" rx="1.2" fill="#FFFFFF" />
      </motion.g>
      {/* Bottom-right teal check pops in */}
      <motion.g
        initial={reduceMotion ? false : { scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 360, damping: 18, delay: 0.42 }}
        style={{ originX: "44px", originY: "44px" }}
      >
        <rect x="35" y="35" width="18" height="18" rx="5" fill="#14B8A0" />
        <motion.path
          d="M40 44.3L43 47.2L48.5 41.2"
          stroke="#141A45"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="16"
          initial={{ strokeDashoffset: reduceMotion ? 0 : 16 }}
          animate={{ strokeDashoffset: 0 }}
          transition={{
            duration: reduceMotion ? 0 : 0.32,
            delay: reduceMotion ? 0 : 0.56,
            ease: "easeOut",
          }}
        />
      </motion.g>
    </svg>
  );
}
