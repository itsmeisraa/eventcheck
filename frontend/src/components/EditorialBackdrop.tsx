interface EditorialBackdropProps {
  variant?: "hero" | "subtle" | "auth";
  className?: string;
}

function Sparkle({
  className,
  color,
  size = 18,
}: {
  className?: string;
  color: string;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M12 1.5C12.9 7.8 16.2 11.1 22.5 12C16.2 12.9 12.9 16.2 12 22.5C11.1 16.2 7.8 12.9 1.5 12C7.8 11.1 11.1 7.8 12 1.5Z"
        fill={color}
      />
    </svg>
  );
}

/**
 * Shared warm-cream editorial decorative layer used across EventCheck pages.
 * Renders subtle organic mint-teal & sand arcs, a faint campus building silhouette,
 * a soft calendar mark, and restrained sparkle accents in light and dark modes.
 */
export function EditorialBackdrop({ variant = "hero", className = "" }: EditorialBackdropProps) {
  const showFullArtwork = variant === "hero" || variant === "auth";

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden select-none ${className}`}
    >
      {/* Top-left sweeping mint-teal organic arc */}
      <svg
        viewBox="0 0 560 360"
        fill="none"
        preserveAspectRatio="xMinYMin slice"
        className={`absolute -left-16 -top-14 ${
          variant === "subtle"
            ? "h-[240px] w-[420px] opacity-45 dark:opacity-25"
            : "h-[280px] w-[460px] sm:h-[340px] sm:w-[560px] opacity-80 dark:opacity-35"
        }`}
      >
        <path
          d="M-40 -30 H340 C260 110 140 190 -40 215 Z"
          className="fill-[#CFECE2] dark:fill-[#14373D]"
        />
        <path
          d="M-40 -30 H245 C185 75 90 135 -40 155 Z"
          className="fill-[#A8DEC9] dark:fill-[#0F524C]"
          opacity="0.7"
        />
      </svg>

      {/* Bottom-right flowing warm sand/cream ribbon */}
      <svg
        viewBox="0 0 720 480"
        fill="none"
        preserveAspectRatio="xMaxYMax slice"
        className={`absolute -bottom-10 -right-12 ${
          variant === "subtle"
            ? "h-[300px] w-[500px] opacity-40 dark:opacity-20"
            : "h-[360px] w-[600px] sm:h-[460px] sm:w-[760px] opacity-85 dark:opacity-30"
        }`}
      >
        <path
          d="M760 40 C610 70 535 160 490 250 C445 340 315 390 175 430 C95 453 45 470 0 500 H760 Z"
          className="fill-[#EFE5D1] dark:fill-[#17213F]"
          opacity="0.78"
        />
        <path
          d="M760 165 C650 185 575 265 505 340 C435 415 335 445 220 500 H760 Z"
          className="fill-[#F3E9D4] dark:fill-[#131C36]"
          opacity="0.92"
        />
      </svg>

      {/* Subtle architectural building watermark & tilted calendar mark (hero & auth) */}
      {showFullArtwork && (
        <>
          {/* Faint tilted calendar icon top-left */}
          <svg
            viewBox="0 0 88 88"
            fill="none"
            className="absolute left-[2.5%] top-[24%] hidden h-16 w-16 -rotate-12 opacity-40 lg:block dark:opacity-20"
          >
            <rect
              x="10"
              y="18"
              width="68"
              height="58"
              rx="12"
              className="fill-[#CBE7DC] stroke-[#8CCAB4] dark:fill-[#14373D] dark:stroke-[#2DD4B5]/40"
              strokeWidth="4"
            />
            <path
              d="M10 34H78"
              className="stroke-[#8CCAB4] dark:stroke-[#2DD4B5]/40"
              strokeWidth="4"
            />
            <rect
              x="26"
              y="10"
              width="7"
              height="16"
              rx="3.5"
              className="fill-[#9AD0BC] dark:fill-[#2DD4B5]/40"
            />
            <rect
              x="55"
              y="10"
              width="7"
              height="16"
              rx="3.5"
              className="fill-[#9AD0BC] dark:fill-[#2DD4B5]/40"
            />
            <g className="fill-[#FBF6EC] dark:fill-[#0B1020]">
              <rect x="22" y="45" width="9" height="8" rx="2" />
              <rect x="39.5" y="45" width="9" height="8" rx="2" />
              <rect x="57" y="45" width="9" height="8" rx="2" />
              <rect x="22" y="59" width="9" height="8" rx="2" />
              <rect x="39.5" y="59" width="9" height="8" rx="2" />
            </g>
          </svg>

          {/* Subtle campus building silhouette watermark anchored bottom-left */}
          <svg
            viewBox="0 0 420 260"
            fill="none"
            className="absolute bottom-0 left-[-24px] hidden h-[220px] w-[360px] opacity-[0.34] md:block lg:h-[270px] lg:w-[440px] dark:opacity-[0.14]"
          >
            {/* Base hill curve */}
            <path
              d="M-20 260 C90 218 245 210 430 255 V265 H-20 Z"
              className="fill-[#E5DAC2] dark:fill-[#26345C]"
            />
            {/* Main university hall */}
            <rect
              x="16"
              y="112"
              width="255"
              height="120"
              rx="4"
              className="fill-[#ECE2CC] dark:fill-[#1D284A]"
            />
            {/* Side wing */}
            <rect
              x="255"
              y="144"
              width="120"
              height="88"
              rx="3"
              className="fill-[#E8DEC7] dark:fill-[#1B2444]"
            />
            {/* Classical clock tower */}
            <rect
              x="104"
              y="46"
              width="58"
              height="70"
              className="fill-[#E9DFC9] dark:fill-[#222F56]"
            />
            <polygon
              points="96,48 133,18 170,48"
              className="fill-[#DFD3B9] dark:fill-[#283764]"
            />
            <circle
              cx="133"
              cy="78"
              r="11"
              className="fill-[#FBF6EC] stroke-[#CFC1A4] dark:fill-[#0B1020] dark:stroke-[#3D4E80]"
              strokeWidth="2.5"
            />
            {/* Cornice lines */}
            <rect
              x="10"
              y="106"
              width="267"
              height="9"
              rx="2"
              className="fill-[#DFD3B9] dark:fill-[#283764]"
            />
            <rect
              x="250"
              y="139"
              width="130"
              height="7"
              rx="2"
              className="fill-[#DFD3B9] dark:fill-[#283764]"
            />
            {/* Arched windows & columns */}
            {[36, 72, 108, 144, 180, 216].map((x) => (
              <g key={x}>
                <path
                  d={`M${x} 162 V138 A10 10 0 0 1 ${x + 20} 138 V162 Z`}
                  className="fill-[#FBF6EC] dark:fill-[#0E162E]"
                  opacity="0.72"
                />
                <path
                  d={`M${x} 214 V188 A10 10 0 0 1 ${x + 20} 188 V214 Z`}
                  className="fill-[#FBF6EC] dark:fill-[#0E162E]"
                  opacity="0.65"
                />
              </g>
            ))}
            {[276, 306, 336].map((x) => (
              <rect
                key={x}
                x={x}
                y="162"
                width="16"
                height="26"
                rx="8"
                className="fill-[#FBF6EC] dark:fill-[#0E162E]"
                opacity="0.6"
              />
            ))}
          </svg>

          {/* Subtle emerald-teal 4-point sparkle near left headline */}
          <Sparkle
            size={22}
            color="#0A9B7E"
            className="absolute left-[13%] top-[21%] hidden opacity-85 md:block dark:opacity-70"
          />
          <Sparkle
            size={11}
            color="#DFB44D"
            className="absolute left-[12.5%] top-[49%] hidden opacity-65 md:block dark:opacity-45"
          />
        </>
      )}
    </div>
  );
}
