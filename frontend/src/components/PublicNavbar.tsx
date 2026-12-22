import { Link, NavLink, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { LayoutDashboard, LogIn, Moon, Sun } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { THEME_TOKENS } from "../theme/colors";
import { BrandLockup } from "./EventCheckLogo";
import { SoundToggle } from "./SoundToggle";

export function PublicNavbar() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();

  const workspacePath =
    user?.role === "ORGANIZER" ? "/organizer" : user?.role === "ADMIN" ? "/dashboard" : "/tickets";

  const links = [
    { to: "/", label: "Home", exact: true },
    { to: "/events", label: "Events" },
    { to: "/clubs", label: "Clubs" },
    ...(user?.role === "PARTICIPANT" ? [{ to: "/tickets", label: "My Tickets" }] : []),
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[#E8DFCB]/85 bg-[#FBF6EC]/92 backdrop-blur-md dark:border-[#232C4D] dark:bg-[#0B1020]/92">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-1.5 px-3 sm:h-16 sm:gap-4 sm:px-6">
        <Link to="/" className="min-w-0 shrink focus-visible:outline-none">
          <BrandLockup compact showSubtitle />
        </Link>

        <nav className="hidden items-center gap-7 md:flex" aria-label="Main navigation">
          {links.map((link) => {
            const active = link.exact
              ? location.pathname === link.to
              : location.pathname.startsWith(link.to);
            return (
              <NavLink
                key={link.to}
                to={link.to}
                className={`relative whitespace-nowrap py-1 text-sm font-semibold transition-colors ${
                  active
                    ? "text-[#0F1B44] dark:text-[#EAF0FF]"
                    : "text-[#535D7C] hover:text-[#0F1B44] dark:text-[#98A3C7] dark:hover:text-[#EAF0FF]"
                }`}
              >
                {link.label}
                {active && (
                  <motion.span
                    layoutId="public-nav-underline"
                    transition={{ type: "spring", stiffness: 360, damping: 30 }}
                    className="absolute -bottom-[20px] left-0 right-0 h-[2.5px] rounded-full bg-[#0A9B7E] dark:bg-[#2DD4B5]"
                  />
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <SoundToggle />
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E8DFCB] bg-white text-[#0F1B44] shadow-[0_4px_12px_rgba(15,27,68,0.05)] transition hover:bg-[#F5EEE0] dark:border-[#232C4D] dark:bg-[#131A33] dark:text-[#EAF0FF] dark:shadow-none dark:hover:bg-[#1C2545]"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4 text-[#F0A935]" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>

          {user ? (
            <Link
              to={workspacePath}
              className={`whitespace-nowrap px-2.5 py-2 text-xs sm:px-4 sm:py-2 sm:text-sm ${THEME_TOKENS.primaryButton}`}
            >
              <LayoutDashboard className="h-3.5 w-3.5" />
              <span>{user.role === "PARTICIPANT" ? "Tickets" : "Portal"}</span>
            </Link>
          ) : (
            <Link
              to="/login"
              className={`whitespace-nowrap px-2.5 py-2 text-xs sm:px-4 sm:py-2 sm:text-sm ${THEME_TOKENS.primaryButton}`}
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Sign in</span>
            </Link>
          )}
        </div>
      </div>

      {/* Compact mobile link row */}
      <nav
        aria-label="Mobile navigation"
        className="no-scrollbar flex items-center gap-5 overflow-x-auto border-t border-[#E8DFCB]/70 px-3.5 py-2 text-xs font-medium sm:px-6 md:hidden dark:border-[#232C4D]"
      >
        {links.map((link) => {
          const active = link.exact
            ? location.pathname === link.to
            : location.pathname.startsWith(link.to);
          return (
            <NavLink
              key={link.to}
              to={link.to}
              className={`whitespace-nowrap shrink-0 ${
                active
                  ? "font-semibold text-[#0A9B7E] dark:text-[#2DD4B5]"
                  : "text-[#535D7C] dark:text-[#98A3C7]"
              }`}
            >
              {link.label}
            </NavLink>
          );
        })}
      </nav>
    </header>
  );
}
