import { Link, useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { FolderFloat } from "../FolderFloat";
import { useTheme } from "../../context/ThemeContext";
import { THEME_TOKENS } from "../../theme/colors";

const GUIDE_ITEMS = [
  { label: "ByteCraft", value: "/clubs/bytecraft" },
  { label: "Nexus", value: "/clubs/nexus" },
  { label: "SOAI", value: "/clubs/soai" },
  { label: "LDC", value: "/clubs/ldc" },
  { label: "ORIGO", value: "/clubs/origo" },
  { label: "RASA", value: "/clubs/rasa" },
  { label: "Free Events", value: "/events" },
];

export function OpenToEveryoneSection() {
  const navigate = useNavigate();
  const { theme } = useTheme();
  const isDark = theme === "dark";

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-20">
      <div className="grid gap-5 rounded-[20px] border border-[#E8DFCB]/90 bg-white p-5 shadow-[0_14px_40px_rgba(15,27,68,0.06)] sm:gap-10 sm:p-12 lg:grid-cols-12 lg:items-center dark:border-[#232C4D] dark:bg-[#131A33]">
        <div className="space-y-3 sm:space-y-4 lg:col-span-7">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-[#0A9B7E] sm:text-xs dark:text-[#2DD4B5]">
            Open campus
          </p>
          <h2 className="font-display text-xl font-bold tracking-tight text-[#0F1B44] sm:text-4xl dark:text-[#EAF0FF]">
            Open to everyone, including students from other universities
          </h2>
          <p className="max-w-xl text-sm leading-relaxed text-[#535D7C] sm:text-base dark:text-[#98A3C7]">
            Visiting students can register in seconds by toggling off &ldquo;I study at ESTIN&rdquo;
            and entering their home institution.
          </p>
          <div className="pt-1 sm:pt-2">
            <Link
              to="/register"
              className={`w-full justify-center px-5 py-2.5 text-sm sm:w-auto ${THEME_TOKENS.primaryButton}`}
            >
              Create free account
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <div className="flex flex-col items-center justify-center overflow-hidden rounded-2xl border border-[#E8DFCB]/70 bg-[#FBF6EC] px-1 pb-5 pt-16 sm:px-6 sm:pb-8 sm:pt-36 lg:col-span-5 dark:border-[#232C4D] dark:bg-[#0B1020]">
          <FolderFloat
            items={GUIDE_ITEMS}
            label="ESTIN Clubs"
            sublabel="Tap to explore"
            trigger="hover"
            defaultOpen={false}
            closeOnSelect
            physics
            drift={0.5}
            onSelect={(path) => navigate(path)}
            folderColor={isDark ? "#232C4D" : "#14205B"}
            frontColor={isDark ? "#2F3C6B" : "#1F2E78"}
            paperColor={isDark ? "#EAF0FF" : "#FBF6EC"}
            itemColor={isDark ? "#131A33" : "#FFFFFF"}
            itemTextColor={isDark ? "#EAF0FF" : "#0F1B44"}
            labelColor="#FFFFFF"
            width={186}
            height={128}
            radius={14}
            spread={124}
            lift={22}
            tilt={6}
            flapAngle={32}
            restAngle={16}
            openDuration={520}
            stagger={45}
            bounce={0.3}
          />
          <p className="mt-4 hidden text-center text-xs text-[#535D7C] sm:block dark:text-[#98A3C7]">
            Tap to open, drag any floating note, or click to jump straight in.
          </p>
        </div>
      </div>
    </section>
  );
}
