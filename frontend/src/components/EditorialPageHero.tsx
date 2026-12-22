import type { ReactNode } from "react";
import { EditorialBackdrop } from "./EditorialBackdrop";
import { THEME_TOKENS } from "../theme/colors";

export interface HeroStat {
  label: string;
  value: string | number;
  accent?: boolean;
}

interface EditorialPageHeroProps {
  accentColor?: string;
  eyebrow: string;
  title: string;
  description: string;
  icon?: ReactNode;
  stats?: HeroStat[];
  actions?: ReactNode;
  rightSlot?: ReactNode;
  className?: string;
}

/**
 * Shared editorial hero card matching the ByteCraft club profile aesthetic:
 * - Solid top accent bar (h-2)
 * - Soft organic corner arcs (EditorialBackdrop subtle)
 * - Crisp white eyebrow pill, framed icon/logo tile, bold display title
 * - Hairline-divided tabular KPI figures & primary/secondary action buttons
 */
export function EditorialPageHero({
  accentColor = "#0A9B7E",
  eyebrow,
  title,
  description,
  icon,
  stats,
  actions,
  rightSlot,
  className = "",
}: EditorialPageHeroProps) {
  return (
    <section className={`relative overflow-hidden ${THEME_TOKENS.surfaceCard} ${className}`}>
      <div className="h-1.5 w-full sm:h-2" style={{ backgroundColor: accentColor }} />
      <EditorialBackdrop variant="subtle" />

      <div
        className={`relative z-10 grid items-center gap-3.5 p-3.5 sm:gap-6 sm:p-8 ${
          rightSlot ? "lg:grid-cols-12" : ""
        }`}
      >
        <div className={`min-w-0 space-y-3 sm:space-y-5 ${rightSlot ? "lg:col-span-7" : ""}`}>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#E8DFCB] bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold text-[#535D7C] shadow-sm sm:gap-2 sm:px-3.5 sm:py-1 sm:text-xs dark:border-[#232C4D] dark:bg-[#0B1020] dark:text-[#98A3C7]">
            <span
              className="h-1.5 w-1.5 shrink-0 rounded-full sm:h-2 sm:w-2"
              style={{ backgroundColor: accentColor }}
              aria-hidden="true"
            />
            {eyebrow}
          </div>

          <div className="flex flex-row items-center gap-3 sm:items-start sm:gap-4">
            {icon && (
              <div className="w-fit shrink-0 rounded-xl border border-[#E8DFCB] bg-white p-1.5 shadow-[0_6px_16px_rgba(15,27,68,0.05)] sm:rounded-2xl sm:p-2 sm:shadow-[0_8px_20px_rgba(15,27,68,0.06)] dark:border-[#232C4D] dark:bg-[#0B1020]">
                {icon}
              </div>
            )}
            <div className="min-w-0">
              <h2 className="font-display text-xl font-bold tracking-tight text-[#0F1B44] sm:text-3xl lg:text-4xl dark:text-[#EAF0FF]">
                {title}
              </h2>
              <p className="mt-0.5 line-clamp-2 max-w-xl text-xs leading-snug text-[#535D7C] sm:mt-1.5 sm:line-clamp-none sm:text-[15px] sm:leading-relaxed dark:text-[#98A3C7]">
                {description}
              </p>
            </div>
          </div>

          {stats && stats.length > 0 && (
            <div
              className={`grid max-w-xl gap-2.5 border-t border-[#E8DFCB] pt-3 sm:gap-6 sm:pt-5 dark:border-[#232C4D] ${
                stats.length === 2
                  ? "grid-cols-2"
                  : stats.length === 3
                    ? "grid-cols-3"
                    : "grid-cols-2 sm:grid-cols-4"
              }`}
            >
              {stats.map((stat) => (
                <div key={stat.label} className="min-w-0">
                  <div
                    className={`truncate font-display text-lg font-bold tabular-nums sm:text-3xl ${
                      stat.accent ? "" : "text-[#0F1B44] dark:text-[#EAF0FF]"
                    }`}
                    style={stat.accent ? { color: accentColor } : undefined}
                  >
                    {stat.value}
                  </div>
                  <div className="mt-0.5 truncate text-[11px] font-medium text-[#535D7C] sm:text-xs dark:text-[#98A3C7]">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>
          )}

          {actions && (
            <div className="flex flex-wrap items-center gap-2 pt-0.5 sm:gap-3 sm:pt-1">
              {actions}
            </div>
          )}
        </div>

        {rightSlot && <div className="lg:col-span-5">{rightSlot}</div>}
      </div>
    </section>
  );
}
