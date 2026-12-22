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
  { label: "Free Events", value: "/events" },
];

export function OpenToEveryoneSection() {
  const navigate = useNavigate();
  const { theme } = useTheme();
  const isDark = theme === "dark";

  return (
    <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <div className="grid gap-10 rounded-[20px] border border-[#E8DFCB]/90 bg-white p-8 shadow-[0_14px_40px_rgba(15,27,68,0.06)] sm:p-12 lg:grid-cols-12 lg:items-center dark:border-[#232C4D] dark:bg-[#131A33]">
        <div className="space-y-4 lg:col-span-7">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#0A9B7E] dark:text-[#2DD4B5]">
            Open campus
          </p>
          <h2 className="font-display text-3xl font-bold tracking-tight text-[#0F1B44] sm:text-4xl dark:text-[#EAF0FF]">
            Open to everyone, including students from other universities
          </h2>
          <p className="max-w-xl text-sm leading-relaxed text-[#535D7C] sm:text-base dark:text-[#98A3C7]">
            External students visiting Béjaïa for hackathons, CTFs, datathons, or hikes can register
            in seconds by toggling off &ldquo;I study at ESTIN&rdquo; and entering their home
            institution. Organizers see guest institution badges cleanly on the check-in list.
          </p>
          <div className="pt-2">
            <Link to="/register" className={`px-5 py-2.5 text-sm ${THEME_TOKENS.primaryButton}`}>
              Create free account
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E8DFCB]/70 bg-[#FBF6EC] px-6 pb-8 pt-36 lg:col-span-5 dark:border-[#232C4D] dark:bg-[#0B1020]">
          <FolderFloat
            items={GUIDE_ITEMS}
            label="ESTIN Clubs"
            sublabel="Hover or click to explore"
            trigger="hover"
            defaultOpen={false}
            closeOnSelect
            physics
            drift={0.5}
            onSelect={(path) => navigate(path)}
            folderColor={isDark ? "#232C4D" : "#1F2A7A"}
            frontColor={isDark ? "#2F3C6B" : "#293899"}
            paperColor={isDark ? "#EAF0FF" : "#FBF5E9"}
            itemColor={isDark ? "#131A33" : "#FFFFFF"}
            itemTextColor={isDark ? "#EAF0FF" : "#141A45"}
            labelColor="#FFFFFF"
            width={212}
            height={148}
            radius={14}
            spread={150}
            lift={28}
            tilt={7}
            flapAngle={34}
            restAngle={16}
            openDuration={520}
            stagger={45}
            bounce={0.3}
          />
          <p className="mt-5 text-center text-xs text-[#5D6485] dark:text-[#98A3C7]">
            Hover to open, drag any floating note, or click to jump straight in.
          </p>
        </div>
      </div>
    </section>
  );
}
