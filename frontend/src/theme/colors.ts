export const PRODUCT_NAME = "EventTracker";
export const PRODUCT_SHORT = "EventTracker";
export const PRODUCT_SUBTITLE = "ESTIN Campus Event Platform";

/**
 * Single source of truth for the "University Event Pass" design system:
 * - One accent color: ESTIN Blue (#1D4ED8 light / #3B82F6 dark)
 * - Warm off-white light mode (#FAF9F6) + Rich deep-blue dark mode (#0B1324)
 * - Fixed club colors used sparingly (tags, strips, charts)
 */
export const ESTIN_ACCENT = {
  light: "#1D4ED8",
  dark: "#3B82F6",
} as const;

export const THEME_TOKENS = {
  radii: {
    shell: "rounded-3xl",
    card: "rounded-2xl",
    input: "rounded-xl",
    pill: "rounded-full",
  },
  spacing: {
    page: "mx-auto max-w-6xl px-4 py-8 sm:px-6",
    cardPad: "p-5 sm:p-6",
  },
  surfaceCard:
    "rounded-2xl border border-slate-200/90 bg-white shadow-sm dark:border-slate-800 dark:bg-[#111C33]",
  surfaceInteractive:
    "rounded-2xl border border-slate-200/90 bg-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md dark:border-slate-800 dark:bg-[#111C33] dark:hover:border-blue-500/50",
  inputBase:
    "w-full rounded-xl border border-slate-300 bg-white text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 dark:border-slate-700 dark:bg-[#0D162B] dark:text-white dark:placeholder-slate-500 dark:focus:border-blue-400 dark:focus:ring-blue-400/25",
  primaryButton:
    "inline-flex items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] font-semibold text-white shadow-sm transition hover:bg-[#1E40AF] focus:outline-none focus:ring-2 focus:ring-blue-500/40 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#2563EB] dark:hover:bg-[#3B82F6]",
  secondaryButton:
    "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-400/30 dark:border-slate-700 dark:bg-[#111C33] dark:text-slate-200 dark:hover:bg-slate-800",
} as const;

export const CLUB_COLORS: Record<string, string> = {
  ByteCraft: "#6366F1",
  Nexus: "#10B981",
  SOAI: "#F59E0B",
  LDC: "#EC4899",
  ORIGO: "#0EA5E9",
};

export const CLUB_LOGOS: Record<string, string> = {
  ByteCraft: "/branding/bytecraft.jpg",
  Nexus: "/branding/nexus.jpg",
  SOAI: "/branding/soai.jpg",
  LDC: "/branding/ldc.jpg",
  ORIGO: "/branding/origo.png",
};

export const EVENTTRACKER_LOGO: string = "/branding/eventtracker.svg";

export function getClubColor(clubName: string, fallback = "#1D4ED8"): string {
  return CLUB_COLORS[clubName] || fallback;
}

export function getClubLogo(clubName: string): string | null {
  return CLUB_LOGOS[clubName] || null;
}

export function toChartNumber(value: string | null | undefined): number {
  const n = Number(value ?? 0);
  return Number.isFinite(n) ? n : 0;
}

export function getHeatmapTone(ratePct: number, hasData: boolean, isDark: boolean) {
  if (!hasData) {
    return isDark
      ? { bg: "#17233b", text: "#94a3b8", border: "#1e293b" }
      : { bg: "#f1f5f9", text: "#475569", border: "#e2e8f0" };
  }
  if (ratePct >= 85) {
    return isDark
      ? { bg: "rgba(16, 185, 129, 0.28)", text: "#ecfdf5", border: "rgba(52, 211, 153, 0.4)" }
      : { bg: "#059669", text: "#ffffff", border: "#047857" };
  }
  if (ratePct >= 65) {
    return isDark
      ? { bg: "rgba(29, 78, 216, 0.32)", text: "#eff6ff", border: "rgba(59, 130, 246, 0.45)" }
      : { bg: "#1D4ED8", text: "#ffffff", border: "#1E40AF" };
  }
  if (ratePct >= 40) {
    return isDark
      ? { bg: "rgba(245, 158, 11, 0.28)", text: "#fffbeb", border: "rgba(251, 191, 36, 0.4)" }
      : { bg: "#f59e0b", text: "#0f172a", border: "#d97706" };
  }
  return isDark
    ? { bg: "rgba(244, 63, 94, 0.28)", text: "#fff1f2", border: "rgba(251, 113, 133, 0.4)" }
    : { bg: "#fecdd3", text: "#881337", border: "#fda4af" };
}
