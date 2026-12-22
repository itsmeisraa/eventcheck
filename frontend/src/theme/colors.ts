export const PRODUCT_NAME = "EventCheck";
export const PRODUCT_SHORT = "EventCheck";
export const PRODUCT_SUBTITLE = "for ESTIN";
export const PRODUCT_TAGLINE = "Free campus events, QR passes, and club insights";

export const EVENTCHECK_LOGO = "/branding/eventcheck-logo.svg";
export const ESTIN_LOGO = "/branding/estin.png";
export const CAMPUS_NIGHT_DESKTOP = "/branding/campus-night.jpg";
export const CAMPUS_NIGHT_MOBILE = "/branding/campus-night-mobile.jpg";

/**
 * Single source of truth for the EventCheck design system:
 * Light (default): warm cream #FBF5E9, cards #FFFFFF, border #E8DFCB, text #141A45,
 *   muted #5D6485, primary navy #1F2A7A, accent teal #14B8A0 (#0B8F78 for AA text).
 * Dark: #0B1020, cards #131A33, border #232C4D, text #EAF0FF, muted #98A3C7,
 *   primary #8FA2FF, accent #2DD4B5.
 */
export const PALETTE = {
  light: {
    bg: "#FBF6EC",
    card: "#FFFFFF",
    border: "#E8DFCB",
    text: "#0F1B44",
    muted: "#535D7C",
    primary: "#14205B",
    accent: "#0A9B7E",
    accentText: "#0A9B7E",
    warn: "#D98A0B",
    error: "#D6423A",
  },
  dark: {
    bg: "#0B1020",
    card: "#131A33",
    border: "#232C4D",
    text: "#EAF0FF",
    muted: "#98A3C7",
    primary: "#8FA2FF",
    accent: "#2DD4B5",
    accentText: "#2DD4B5",
    warn: "#F0A935",
    error: "#F06C65",
  },
} as const;

export const THEME_TOKENS = {
  radii: {
    shell: "rounded-2xl",
    card: "rounded-[16px]",
    input: "rounded-xl",
    pill: "rounded-full",
  },
  spacing: {
    page: "mx-auto max-w-6xl px-4 py-8 sm:px-6",
    cardPad: "p-5 sm:p-6",
  },
  surfaceCard:
    "rounded-[16px] border border-[#E8DFCB]/90 bg-white shadow-[0_8px_28px_rgba(15,27,68,0.05)] dark:border-[#232C4D] dark:bg-[#131A33] dark:shadow-[0_12px_32px_rgba(0,0,0,0.28)]",
  surfaceInteractive:
    "rounded-[16px] border border-[#E8DFCB]/90 bg-white shadow-[0_8px_28px_rgba(15,27,68,0.05)] transition duration-200 hover:-translate-y-0.5 hover:border-[#0A9B7E]/40 hover:shadow-[0_14px_34px_rgba(15,27,68,0.08)] dark:border-[#232C4D] dark:bg-[#131A33] dark:shadow-[0_12px_32px_rgba(0,0,0,0.28)] dark:hover:border-[#2DD4B5]/45",
  inputBase:
    "w-full rounded-xl border border-[#E8DFCB] bg-white text-sm text-[#0F1B44] placeholder-[#5D6485]/70 outline-none transition focus:border-[#14205B] focus:ring-2 focus:ring-[#0A9B7E]/25 dark:border-[#232C4D] dark:bg-[#0B1020] dark:text-[#EAF0FF] dark:placeholder-[#98A3C7]/60 dark:focus:border-[#2DD4B5] dark:focus:ring-[#2DD4B5]/25",
  primaryButton:
    "inline-flex items-center justify-center gap-2 rounded-xl bg-[#14205B] font-semibold text-white shadow-[0_8px_20px_rgba(20,32,91,0.18)] transition hover:bg-[#0F1948] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A9B7E] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBF6EC] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#8FA2FF] dark:text-[#0B1020] dark:shadow-none dark:hover:bg-[#A6B6FF] dark:focus-visible:ring-offset-[#0B1020]",
  accentButton:
    "inline-flex items-center justify-center gap-2 rounded-xl bg-[#0A9B7E] font-semibold text-white shadow-[0_8px_18px_rgba(10,155,126,0.22)] transition hover:bg-[#08866C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14205B] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#2DD4B5] dark:text-[#0B1020] dark:shadow-none dark:hover:bg-[#49E0C4]",
  secondaryButton:
    "inline-flex items-center justify-center gap-2 rounded-xl border border-[#E8DFCB] bg-white font-semibold text-[#0F1B44] shadow-[0_4px_14px_rgba(15,27,68,0.04)] transition hover:bg-[#F5EEE0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A9B7E] dark:border-[#232C4D] dark:bg-[#131A33] dark:text-[#EAF0FF] dark:shadow-none dark:hover:bg-[#1C2545]",
} as const;

/**
 * Muted club brand colors used ONLY on ticket strips, chips, chart series, and club pages.
 */
export const CLUB_COLORS: Record<string, string> = {
  ByteCraft: "#2BA5C9",
  Nexus: "#3DAA6B",
  SOAI: "#4B6FD6",
  LDC: "#D9A21B",
  ORIGO: "#0EA5E9",
  RASA: "#E0702F",
};

/** Pale background tints and dark foreground shades for LiquidDrag showcase slides. */
export const CLUB_SLIDE_THEMES: Record<
  string,
  { bg: string; fg: string; darkBg: string; darkFg: string }
> = {
  ByteCraft: { bg: "#E7F5FA", fg: "#0E4B5E", darkBg: "#112833", darkFg: "#8FD9EE" },
  Nexus: { bg: "#E9F6EE", fg: "#164A2C", darkBg: "#112B1E", darkFg: "#8FDCA9" },
  SOAI: { bg: "#ECF0FC", fg: "#1E3272", darkBg: "#141E3D", darkFg: "#A4B8F5" },
  LDC: { bg: "#FBF3DE", fg: "#624604", darkBg: "#2B220B", darkFg: "#F4D174" },
  ORIGO: { bg: "#E7F4FB", fg: "#0E4A63", darkBg: "#0E2431", darkFg: "#8FD6EE" },
  RASA: { bg: "#FCEEE6", fg: "#682C0C", darkBg: "#2E190E", darkFg: "#F5AC80" },
};

export const CLUB_LOGOS: Record<string, string> = {
  ByteCraft: "/branding/bytecraft.jpg",
  Nexus: "/branding/nexus.jpg",
  SOAI: "/branding/soai.jpg",
  LDC: "/branding/ldc.jpg",
  ORIGO: "/branding/origo.png",
  RASA: "/branding/rasa.png",
};

/** Muted chart palette (max 5 colors). */
export const CHART_SERIES_COLORS = ["#1F2A7A", "#14B8A0", "#2BA5C9", "#D9A21B", "#E0702F"] as const;

export function getClubColor(clubName: string, fallback = "#1F2A7A"): string {
  return CLUB_COLORS[clubName] || fallback;
}

export function getClubSlideTheme(clubName: string, isDark = false) {
  const entry = CLUB_SLIDE_THEMES[clubName] || CLUB_SLIDE_THEMES.ByteCraft;
  return isDark ? { bg: entry.darkBg, fg: entry.darkFg } : { bg: entry.bg, fg: entry.fg };
}

export function getClubLogo(clubName: string): string | null {
  return CLUB_LOGOS[clubName] || null;
}

/**
 * DZD display formatting helpers using integer/string math ONLY (never float math).
 */
export function parseDzdToInt(value: string | number | null | undefined): bigint {
  if (value === null || value === undefined) return 0n;
  const raw = String(value)
    .trim()
    .replace(/[^\d-]/g, "");
  if (!raw || raw === "-") return 0n;
  try {
    return BigInt(raw);
  } catch {
    return 0n;
  }
}

export function formatDzd(value: string | number | bigint | null | undefined): string {
  const amount = typeof value === "bigint" ? value : parseDzdToInt(value);
  const negative = amount < 0n;
  const digits = (negative ? -amount : amount).toString();
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return `${negative ? "-" : ""}${grouped} DZD`;
}

export function toChartNumber(value: string | null | undefined): number {
  const n = Number(parseDzdToInt(value));
  return Number.isFinite(n) ? n : 0;
}

export function getHeatmapTone(ratePct: number, hasData: boolean, isDark: boolean) {
  if (!hasData) {
    return isDark
      ? { bg: "#18203B", text: "#98A3C7", border: "#232C4D" }
      : { bg: "#F3EBDB", text: "#5D6485", border: "#E8DFCB" };
  }
  if (ratePct >= 85) {
    return isDark
      ? { bg: "rgba(45, 212, 181, 0.25)", text: "#D5FBF3", border: "rgba(45, 212, 181, 0.45)" }
      : { bg: "#0B8F78", text: "#FFFFFF", border: "#097562" };
  }
  if (ratePct >= 65) {
    return isDark
      ? { bg: "rgba(143, 162, 255, 0.28)", text: "#EAF0FF", border: "rgba(143, 162, 255, 0.45)" }
      : { bg: "#1F2A7A", text: "#FFFFFF", border: "#182163" };
  }
  if (ratePct >= 40) {
    return isDark
      ? { bg: "rgba(217, 138, 11, 0.25)", text: "#FFF3DA", border: "rgba(217, 138, 11, 0.45)" }
      : { bg: "#D98A0B", text: "#FFFFFF", border: "#B77207" };
  }
  return isDark
    ? { bg: "rgba(214, 66, 58, 0.25)", text: "#FFE4E2", border: "rgba(214, 66, 58, 0.45)" }
    : { bg: "#F8DCD9", text: "#8C211B", border: "#F0B9B4" };
}
