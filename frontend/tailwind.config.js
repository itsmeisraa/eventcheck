/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', "Inter", "system-ui", "sans-serif"],
      },
      colors: {
        canvas: {
          light: "#eceef4",
          dark: "#0b0f19",
        },
        sidebar: {
          light: "#f6f7fb",
          dark: "#101624",
        },
        surface: {
          light: "#ffffff",
          dark: "#151c2c",
        },
      },
      boxShadow: {
        shell: "0 20px 60px -20px rgba(30, 41, 59, 0.14)",
        card: "0 4px 20px -4px rgba(15, 23, 42, 0.06)",
        pill: "0 2px 10px -2px rgba(15, 23, 42, 0.08)",
      },
    },
  },
  plugins: [],
};
