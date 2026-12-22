import { Link, NavLink } from "react-router-dom";
import { CalendarDays, LayoutDashboard, LogIn, Moon, Sun, Ticket, Users } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { PRODUCT_NAME, THEME_TOKENS } from "../theme/colors";
import { EstinLogo } from "./EstinLogo";
import { SoundToggle } from "./SoundToggle";

export function PublicNavbar() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const workspacePath =
    user?.role === "ORGANIZER" ? "/organizer" : user?.role === "ADMIN" ? "/dashboard" : "/tickets";

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition sm:text-sm ${
      isActive
        ? "bg-blue-50 text-[#1D4ED8] dark:bg-blue-500/15 dark:text-blue-300"
        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-[#FAF9F6]/90 backdrop-blur-md dark:border-slate-800 dark:bg-[#0B1324]/90">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-5">
          <Link to="/" className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <EstinLogo sizeClass="h-9 w-9" />
              <svg
                className="h-9 w-9 text-[#1D4ED8] dark:text-[#3B82F6]"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              ></svg>
            </div>
            <div className="hidden sm:block">
              <div className="font-display text-sm font-bold tracking-tight text-slate-900 dark:text-white">
                {PRODUCT_NAME}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Free Campus Events &amp; Participant Tracking
              </div>
            </div>
          </Link>

          <nav className="flex items-center gap-1">
            <NavLink to="/" end className={linkClass}>
              Home
            </NavLink>
            <NavLink to="/events" className={linkClass}>
              <CalendarDays className="h-3.5 w-3.5" />
              Events
            </NavLink>
            <NavLink to="/clubs" className={linkClass}>
              <Users className="h-3.5 w-3.5" />
              Clubs
            </NavLink>
            {user?.role === "PARTICIPANT" && (
              <NavLink to="/tickets" className={linkClass}>
                <Ticket className="h-3.5 w-3.5" />
                My Pass
              </NavLink>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <SoundToggle />
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle dark mode"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500/30 dark:border-slate-700 dark:bg-[#111C33] dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>

          {user ? (
            <Link
              to={workspacePath}
              className={`px-4 py-2 text-xs sm:text-sm ${THEME_TOKENS.primaryButton}`}
            >
              <LayoutDashboard className="h-3.5 w-3.5" />
              <span>{user.role === "PARTICIPANT" ? "My Tickets" : "Dashboard"}</span>
            </Link>
          ) : (
            <Link
              to="/login"
              className={`px-4 py-2 text-xs sm:text-sm ${THEME_TOKENS.primaryButton}`}
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Sign In</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
