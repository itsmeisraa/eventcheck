import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: [
    path.join(__dirname, "index.html"),
    path.join(__dirname, "src/**/*.{ts,tsx,js,jsx}"),
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Space Grotesk"', "Inter", "system-ui", "sans-serif"],
        sans: ["Inter", "system-ui", "sans-serif"],
      },
      colors: {
        cream: "#FBF5E9",
        navy: {
          DEFAULT: "#1F2A7A",
          ink: "#141A45",
          darkBg: "#0B1020",
          darkCard: "#131A33",
          darkBorder: "#232C4D",
        },
        tealAccent: {
          DEFAULT: "#14B8A0",
          text: "#0B8F78",
          dark: "#2DD4B5",
        },
        line: {
          light: "#E8DFCB",
          dark: "#232C4D",
        },
        muted: {
          light: "#5D6485",
          dark: "#98A3C7",
        },
        status: {
          warn: "#D98A0B",
          error: "#D6423A",
        },
      },
      keyframes: {
        shimmer: {
          "0%": { transform: "translateX(-100%)" },
          "100%": { transform: "translateX(100%)" },
        },
        marquee: {
          "0%": { transform: "translateX(0%)" },
          "100%": { transform: "translateX(-50%)" },
        },
        fadeUp: {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        scanSweep: {
          "0%": { transform: "translateY(0%)" },
          "50%": { transform: "translateY(100%)" },
          "100%": { transform: "translateY(0%)" },
        },
      },
      animation: {
        shimmer: "shimmer 1.6s ease-in-out infinite",
        marquee: "marquee 28s linear infinite",
        "fade-up": "fadeUp 0.36s cubic-bezier(0.16, 1, 0.3, 1) both",
        "scan-sweep": "scanSweep 3s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
