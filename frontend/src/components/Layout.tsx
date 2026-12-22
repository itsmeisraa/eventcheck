import { useState, type ReactNode } from "react";
import { NavLink, Link, useNavigate } from "react-router-dom";
import {
  BarChart3,
  Building2,
  CalendarDays,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Plus,
  QrCode,
  Sun,
  Ticket,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { PRODUCT_NAME, THEME_TOKENS } from "../theme/colors";
import { ClubLogo } from "./ClubBadge";
import { ColdStartBanner } from "./ColdStartBanner";
import { EstinLogo } from "./EstinLogo";
import { SoundToggle } from "./SoundToggle";

interface NavItem {
  to: string;
  label: string;
  icon: typeof CalendarDays;
  end?: boolean;
}

export function Layout({
  title,
  subtitle,
  children,
}: {
  title?: string;
  subtitle?: string;
  children: ReactNode;
}) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: NavItem[] = [
    { to: "/events", label: "Events", icon: CalendarDays },
    { to: "/clubs", label: "Clubs", icon: Users },
  ];

  if (user?.role === "PARTICIPANT") {
    navItems.push({ to: "/tickets", label: "My Tickets", icon: Ticket });
  }
  if (user?.role === "ORGANIZER") {
    navItems.push(
      { to: "/organizer", label: "Overview", icon: LayoutDashboard },
      { to: "/dashboard", label: "Dashboard", icon: BarChart3 },
      { to: "/scanner", label: "Scanner", icon: QrCode },
    );
  }
  if (user?.role === "ADMIN") {
    navItems.push(
      { to: "/dashboard", label: "Dashboard", icon: BarChart3 },
      { to: "/admin/clubs", label: "Clubs (Read-only)", icon: Building2 },
    );
  }

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const firstName = user?.full_name.split(" ")[0] || "Guest";
  const initials = (user?.full_name || "G")
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <Link
          to="/"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-2.5 px-2 py-1.5"
        >
          <EstinLogo sizeClass="h-9 w-9" />
          <div className="min-w-0">
            <div className="font-display truncate text-sm font-bold tracking-tight text-slate-900 dark:text-white">
              {PRODUCT_NAME}
            </div>
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {user?.role === "ADMIN"
                ? "Admin Portal"
                : user?.role === "ORGANIZER"
                  ? "Organizer Portal"
                  : "Student Portal"}
            </div>
          </div>
        </Link>

        <nav className="mt-7 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                    isActive
                      ? "bg-blue-50 text-[#1D4ED8] dark:bg-blue-500/15 dark:text-blue-300"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-white"
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </NavLink>
            );
          })}

          {user?.role === "ORGANIZER" && (
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                navigate("/organizer?create=1");
              }}
              className="mt-3 flex w-full items-center gap-2.5 rounded-xl border border-dashed border-blue-300 px-3.5 py-2.5 text-sm font-semibold text-[#1D4ED8] transition hover:bg-blue-50 dark:border-blue-500/40 dark:text-blue-300 dark:hover:bg-blue-500/10"
            >
              <Plus className="h-4 w-4" />
              New Event
            </button>
          )}
        </nav>
      </div>

      <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
        {user ? (
          <div className="space-y-3">
            <div className="flex items-center gap-3 px-2">
              {user.club ? (
                <ClubLogo
                  name={user.club.name}
                  fallbackColor={user.club.color}
                  sizeClass="h-9 w-9 rounded-full"
                />
              ) : (
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1D4ED8] text-xs font-bold text-white">
                  {initials}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                  {user.full_name}
                </p>
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                  {user.club ? `${user.club.name} · Officer` : user.role}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className={`w-full py-2 text-xs ${THEME_TOKENS.secondaryButton}`}
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>
        ) : (
          <Link
            to="/login"
            onClick={() => setMobileOpen(false)}
            className={`w-full py-2.5 text-sm ${THEME_TOKENS.primaryButton}`}
          >
            <LogIn className="h-4 w-4" />
            Sign in
          </Link>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-slate-900 dark:bg-[#0B1324] dark:text-slate-100">
      <div className="mx-auto flex min-h-screen max-w-[1440px]">
        {/* Desktop Sidebar */}
        <aside className="hidden w-64 shrink-0 border-r border-slate-200/80 bg-white lg:block dark:border-slate-800 dark:bg-[#0E172B]">
          {renderSidebarContent()}
        </aside>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm"
              onClick={() => setMobileOpen(false)}
            />
            <aside className="relative z-10 w-72 max-w-[82vw] bg-white shadow-2xl dark:bg-[#0E172B]">
              <button
                type="button"
                aria-label="Close navigation"
                onClick={() => setMobileOpen(false)}
                className="absolute right-3 top-4 rounded-full p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
              {renderSidebarContent()}
            </aside>
          </div>
        )}

        {/* Main Content */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 bg-white/80 px-4 py-4 backdrop-blur-md sm:px-6 dark:border-slate-800 dark:bg-[#0E172B]/80">
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Open menu"
                onClick={() => setMobileOpen(true)}
                className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <h1 className="font-display text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
                  {title || `Welcome, ${firstName}`}
                </h1>
                {subtitle && (
                  <p className="text-xs text-slate-500 sm:text-sm dark:text-slate-400">
                    {subtitle}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              {user && (
                <span className="hidden rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700 sm:inline-flex dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  {user.role}
                </span>
              )}
              {user?.club && (
                <span
                  className="hidden items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold text-white sm:inline-flex"
                  style={{ backgroundColor: user.club.color }}
                >
                  <ClubLogo
                    name={user.club.name}
                    fallbackColor={user.club.color}
                    sizeClass="h-4 w-4 rounded-full"
                  />
                  {user.club.name}
                </span>
              )}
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
              {user?.role === "ORGANIZER" ? (
                <Link
                  to="/scanner"
                  className={`px-4 py-2 text-xs sm:text-sm ${THEME_TOKENS.primaryButton}`}
                >
                  <QrCode className="h-4 w-4" />
                  <span className="hidden sm:inline">Scan QR</span>
                </Link>
              ) : !user ? (
                <Link
                  to="/login"
                  className={`px-4 py-2 text-xs sm:text-sm ${THEME_TOKENS.primaryButton}`}
                >
                  Sign in
                </Link>
              ) : null}
            </div>
          </header>

          <ColdStartBanner />

          <main className="flex-1 p-4 sm:p-6">{children}</main>
        </div>
      </div>
    </div>
  );
}
