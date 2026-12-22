import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Building2,
  CalendarDays,
  Home,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Plus,
  QrCode,
  Sun,
  Ticket,
  UserPlus,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { getClubColor, THEME_TOKENS } from "../theme/colors";
import { ClubLogo } from "./ClubBadge";
import { BrandLockup } from "./EventCheckLogo";

interface DrawerLink {
  to: string;
  label: string;
  icon: typeof Home;
  end?: boolean;
}

export function PublicNavbar() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const workspacePath =
    user?.role === "ORGANIZER" ? "/organizer" : user?.role === "ADMIN" ? "/dashboard" : "/tickets";

  const links = [
    { to: "/", label: "Home", exact: true },
    { to: "/events", label: "Events" },
    { to: "/clubs", label: "Clubs" },
    ...(user?.role === "PARTICIPANT" ? [{ to: "/tickets", label: "My Tickets" }] : []),
  ];

  const drawerLinks: DrawerLink[] = [
    { to: "/", label: "Home", icon: Home, end: true },
    { to: "/events", label: "Events", icon: CalendarDays },
    { to: "/clubs", label: "Clubs", icon: Users },
  ];

  if (user?.role === "PARTICIPANT") {
    drawerLinks.push({ to: "/tickets", label: "My Tickets", icon: Ticket });
  }
  if (user?.role === "ORGANIZER") {
    drawerLinks.push(
      { to: "/organizer", label: "Overview", icon: LayoutDashboard },
      { to: "/scanner", label: "Scanner", icon: QrCode },
      { to: "/dashboard", label: "Finance & Insights", icon: Wallet },
    );
  }
  if (user?.role === "ADMIN") {
    drawerLinks.push(
      { to: "/dashboard", label: "Finance & Insights", icon: Wallet },
      { to: "/admin/clubs", label: "Clubs Overview", icon: Building2 },
    );
  }

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!sidebarOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSidebarOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [sidebarOpen]);

  const initials = (user?.full_name || "G")
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const handleLogout = () => {
    setSidebarOpen(false);
    logout();
    navigate("/login");
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[#E8DFCB]/85 bg-[#FBF6EC]/92 backdrop-blur-md dark:border-[#232C4D] dark:bg-[#0B1020]/92">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-2 px-3 sm:h-16 sm:gap-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
              aria-expanded={sidebarOpen}
              aria-controls="public-sidebar-drawer"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E8DFCB] bg-white text-[#0F1B44] shadow-[0_4px_12px_rgba(15,27,68,0.05)] transition hover:bg-[#F5EEE0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A9B7E] dark:border-[#232C4D] dark:bg-[#131A33] dark:text-[#EAF0FF] dark:shadow-none dark:hover:bg-[#1C2545]"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Link to="/" className="min-w-0 shrink focus-visible:outline-none">
              <BrandLockup compact showSubtitle />
            </Link>
          </div>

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
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E8DFCB] bg-white text-[#0F1B44] shadow-[0_4px_12px_rgba(15,27,68,0.05)] transition hover:bg-[#F5EEE0] sm:h-9 sm:w-9 dark:border-[#232C4D] dark:bg-[#131A33] dark:text-[#EAF0FF] dark:shadow-none dark:hover:bg-[#1C2545]"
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
                className={`whitespace-nowrap px-3 py-2 text-xs sm:px-4 sm:py-2 sm:text-sm ${THEME_TOKENS.primaryButton}`}
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                <span>{user.role === "PARTICIPANT" ? "Tickets" : "Portal"}</span>
              </Link>
            ) : (
              <Link
                to="/login"
                className={`whitespace-nowrap px-3 py-2 text-xs sm:px-4 sm:py-2 sm:text-sm ${THEME_TOKENS.primaryButton}`}
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Sign in</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      <AnimatePresence>
        {sidebarOpen && (
          <div
            className="fixed inset-0 z-50 flex"
            role="dialog"
            aria-modal="true"
            aria-label="Navigation sidebar"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setSidebarOpen(false)}
              className="fixed inset-0 bg-[#0B1020]/50 backdrop-blur-[2px]"
            />

            <motion.aside
              id="public-sidebar-drawer"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 380, damping: 36 }}
              className="relative z-10 flex h-[100dvh] w-72 max-w-[84vw] flex-col justify-between border-r border-[#E8DFCB] bg-white p-4 shadow-2xl dark:border-[#232C4D] dark:bg-[#131A33]"
            >
              <div className="flex min-h-0 flex-1 flex-col">
                <div className="flex items-center justify-between gap-2 px-1 py-1">
                  <Link
                    to="/"
                    onClick={() => setSidebarOpen(false)}
                    className="min-w-0 focus-visible:outline-none"
                  >
                    <BrandLockup compact showSubtitle />
                  </Link>
                  <button
                    type="button"
                    aria-label="Close sidebar"
                    onClick={() => setSidebarOpen(false)}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#5D6485] transition hover:bg-[#F4ECDC] hover:text-[#0F1B44] dark:text-[#98A3C7] dark:hover:bg-[#1C2545] dark:hover:text-[#EAF0FF]"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="mt-2 px-1.5 text-[11px] font-medium text-[#5D6485] dark:text-[#98A3C7]">
                  {user?.role === "ADMIN"
                    ? "Admin · Read-only"
                    : user?.role === "ORGANIZER"
                      ? `Organizer · ${user.club?.name || "Club"}`
                      : user?.role === "PARTICIPANT"
                        ? "Participant Portal"
                        : "ESTIN Amizour"}
                </div>

                <nav
                  className="mt-5 flex-1 space-y-1 overflow-y-auto"
                  aria-label="Sidebar navigation"
                >
                  {drawerLinks.map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.end}
                        onClick={() => setSidebarOpen(false)}
                        className={({ isActive }) =>
                          `flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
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
                        setSidebarOpen(false);
                        navigate("/organizer?create=1");
                      }}
                      className="mt-3 flex min-h-[44px] w-full items-center gap-2.5 rounded-xl border border-dashed border-[#14B8A0] px-3.5 py-2.5 text-sm font-semibold text-[#0B8F78] transition hover:bg-[#14B8A0]/10 dark:border-[#2DD4B5]/70 dark:text-[#2DD4B5]"
                    >
                      <Plus className="h-4 w-4" />
                      New Event
                    </button>
                  )}
                </nav>
              </div>

              <div className="space-y-3 border-t border-[#E8DFCB] pt-4 dark:border-[#232C4D]">
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-[#E8DFCB] bg-[#FBF6EC]/70 px-3.5 py-2 text-sm font-semibold text-[#0F1B44] transition hover:bg-[#F5EEE0] dark:border-[#232C4D] dark:bg-[#0B1020]/60 dark:text-[#EAF0FF] dark:hover:bg-[#1C2545]"
                >
                  <span>{theme === "dark" ? "Dark mode" : "Light mode"}</span>
                  {theme === "dark" ? (
                    <Sun className="h-4 w-4 text-[#F0A935]" />
                  ) : (
                    <Moon className="h-4 w-4" />
                  )}
                </button>

                {user ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-3 px-1">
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
                      className={`min-h-[44px] w-full py-2 text-sm ${THEME_TOKENS.secondaryButton}`}
                    >
                      <LogOut className="h-4 w-4" />
                      Sign out
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Link
                      to="/login"
                      onClick={() => setSidebarOpen(false)}
                      className={`min-h-[44px] w-full py-2.5 text-sm ${THEME_TOKENS.primaryButton}`}
                    >
                      <LogIn className="h-4 w-4" />
                      Sign in
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setSidebarOpen(false)}
                      className={`min-h-[44px] w-full py-2.5 text-sm ${THEME_TOKENS.secondaryButton}`}
                    >
                      <UserPlus className="h-4 w-4" />
                      Create account
                    </Link>
                  </div>
                )}
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
