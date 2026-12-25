import { useState, type ReactNode } from "react";
import { NavLink, Link, useNavigate } from "react-router-dom";
import {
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
  Wallet,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { getClubColor, THEME_TOKENS } from "../theme/colors";
import { ClubLogo } from "./ClubBadge";
import { EditorialBackdrop } from "./EditorialBackdrop";
import { BrandLockup } from "./EventCheckLogo";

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
      { to: "/scanner", label: "Scanner", icon: QrCode },
      { to: "/dashboard", label: "Finance & Insights", icon: Wallet },
    );
  }
  if (user?.role === "ADMIN") {
    navItems.push(
      { to: "/dashboard", label: "Finance & Insights", icon: Wallet },
      { to: "/admin/clubs", label: "Clubs Overview", icon: Building2 },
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

  const renderSidebar = () => (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <Link
          to="/"
          onClick={() => setMobileOpen(false)}
          className="flex items-center px-1.5 py-2 focus-visible:outline-none"
        >
          <BrandLockup compact showSubtitle />
        </Link>

        <div className="mt-2 px-1.5 text-[11px] font-medium text-[#5D6485] dark:text-[#98A3C7]">
          {user?.role === "ADMIN"
            ? "Admin · Read-only"
            : user?.role === "ORGANIZER"
              ? `Organizer · ${user.club?.name || "Club"}`
              : "Participant Portal"}
        </div>

        <nav className="mt-6 space-y-1" aria-label="Workspace navigation">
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
                      ? "bg-[#14205B] text-white shadow-[0_6px_16px_rgba(20,32,91,0.16)] dark:bg-[#8FA2FF] dark:text-[#0B1020] dark:shadow-none"
                      : "text-[#535D7C] hover:bg-[#F5EEE0] hover:text-[#0F1B44] dark:text-[#98A3C7] dark:hover:bg-[#1C2545] dark:hover:text-[#EAF0FF]"
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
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
              className="mt-3 flex w-full items-center gap-2.5 rounded-xl border border-dashed border-[#14B8A0] px-3.5 py-2.5 text-sm font-semibold text-[#0B8F78] transition hover:bg-[#14B8A0]/10 dark:border-[#2DD4B5]/70 dark:text-[#2DD4B5]"
            >
              <Plus className="h-4 w-4" />
              New Event
            </button>
          )}
        </nav>
      </div>

      <div className="border-t border-[#E8DFCB] pt-4 dark:border-[#232C4D]">
        {user ? (
          <div className="space-y-3">
            <div className="flex items-center gap-3 px-1.5">
              {user.club ? (
                <ClubLogo
                  name={user.club.name}
                  fallbackColor={getClubColor(user.club.name, user.club.color)}
                  sizeClass="h-9 w-9 rounded-lg"
                />
              ) : (
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#1F2A7A] text-xs font-bold text-white dark:bg-[#8FA2FF] dark:text-[#0B1020]">
                  {initials}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-[#141A45] dark:text-[#EAF0FF]">
                  {user.full_name}
                </p>
                <p className="truncate text-xs text-[#5D6485] dark:text-[#98A3C7]">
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
    <div className="h-dvh overflow-hidden bg-[#FBF6EC] text-[#0F1B44] dark:bg-[#0B1020] dark:text-[#EAF0FF]">
      <div className="mx-auto flex h-full max-w-[1440px]">
        {/* Desktop Sidebar (fixed to viewport height; only its content
            scrolls internally if the viewport is short, so the sign-out
            block stays pinned at the bottom of the screen) */}
        <aside className="hidden h-dvh w-64 shrink-0 overflow-y-auto border-r border-[#E8DFCB]/85 bg-white/95 shadow-[4px_0_24px_rgba(15,27,68,0.03)] lg:block dark:border-[#232C4D] dark:bg-[#131A33] dark:shadow-none">
          {renderSidebar()}
        </aside>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div className="fixed inset-0 bg-[#0B1020]/50" onClick={() => setMobileOpen(false)} />
            <aside className="relative z-10 h-dvh w-72 max-w-[84vw] border-r border-[#E8DFCB] bg-white shadow-2xl dark:border-[#232C4D] dark:bg-[#131A33]">
              <button
                type="button"
                aria-label="Close navigation"
                onClick={() => setMobileOpen(false)}
                className="absolute right-3 top-4 rounded-lg p-1.5 text-[#5D6485] hover:bg-[#F4ECDC] dark:text-[#98A3C7] dark:hover:bg-[#1C2545]"
              >
                <X className="h-5 w-5" />
              </button>
              {renderSidebar()}
            </aside>
          </div>
        )}

        {/* Main Content (header fixed, body scrolls independently) */}
        <div className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-x-clip">
          <EditorialBackdrop variant="subtle" />
          <header className="relative z-10 flex items-center justify-between gap-2 border-b border-[#E8DFCB]/85 bg-[#FBF6EC]/90 px-3 py-2.5 backdrop-blur-md sm:gap-3 sm:px-6 sm:py-3.5 dark:border-[#232C4D] dark:bg-[#0B1020]/85">
            <div className="flex items-center gap-2.5 min-w-0 sm:gap-3">
              <button
                type="button"
                aria-label="Open sidebar"
                aria-expanded={mobileOpen}
                onClick={() => setMobileOpen(true)}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E8DFCB] bg-white text-[#141A45] shadow-[0_4px_12px_rgba(15,27,68,0.05)] transition hover:bg-[#F4ECDC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A9B7E] lg:hidden dark:border-[#232C4D] dark:bg-[#131A33] dark:text-[#EAF0FF] dark:shadow-none dark:hover:bg-[#1C2545]"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <h1 className="font-display truncate text-lg font-bold tracking-tight sm:text-2xl">
                  {title || `Welcome, ${firstName}`}
                </h1>
                {subtitle && (
                  <p className="truncate text-xs text-[#5D6485] sm:text-sm dark:text-[#98A3C7]">
                    {subtitle}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E8DFCB] bg-white text-[#141A45] transition hover:bg-[#F4ECDC] dark:border-[#232C4D] dark:bg-[#0B1020] dark:text-[#EAF0FF] dark:hover:bg-[#1C2545]"
              >
                {theme === "dark" ? (
                  <Sun className="h-4 w-4 text-[#F0A935]" />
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

          <main className="relative z-10 min-h-0 flex-1 overflow-y-auto p-3 sm:p-6 lg:p-8">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
