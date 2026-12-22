import { useCallback, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Layout } from "./components/Layout";
import { RequireAuth, RequireRole } from "./components/RouteGuards";
import { SplashExperience } from "./components/SplashExperience";
import { AdminClubsPage } from "./pages/AdminClubsPage";
import { ClubDetailPage } from "./pages/ClubDetailPage";
import { ClubsPage } from "./pages/ClubsPage";
import { DashboardPage } from "./pages/DashboardPage";
import { EventDetailsPage } from "./pages/EventDetailsPage";
import { EventsListPage } from "./pages/EventsListPage";
import { LandingPage } from "./pages/LandingPage";
import { LoginPage } from "./pages/LoginPage";
import { MyTicketsPage } from "./pages/MyTicketsPage";
import { OrganizerDashboardPage } from "./pages/OrganizerDashboardPage";
import { RegisterPage } from "./pages/RegisterPage";
import { ScannerPage } from "./pages/ScannerPage";

const INTRO_SESSION_KEY = "ec_intro_seen";

function Shell({
  title,
  subtitle,
  children,
}: {
  title?: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <Layout title={title} subtitle={subtitle}>
      {children}
    </Layout>
  );
}

function PageTransition({ children }: { children: ReactNode }) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
      transition={{ duration: reduceMotion ? 0.08 : 0.22, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

export default function App() {
  const location = useLocation();
  const [showIntro, setShowIntro] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(INTRO_SESSION_KEY) !== "1";
    } catch {
      return false;
    }
  });

  const handleIntroComplete = useCallback(() => {
    try {
      sessionStorage.setItem(INTRO_SESSION_KEY, "1");
    } catch {
      // Ignore storage failures
    }
    setShowIntro(false);
  }, []);

  return (
    <>
      {showIntro && <SplashExperience onComplete={handleIntroComplete} />}

      <AnimatePresence mode="wait" initial={false}>
        <Routes location={location} key={location.pathname}>
          <Route
            path="/"
            element={
              <PageTransition>
                <LandingPage />
              </PageTransition>
            }
          />
          <Route
            path="/login"
            element={
              <PageTransition>
                <LoginPage />
              </PageTransition>
            }
          />
          <Route
            path="/register"
            element={
              <PageTransition>
                <RegisterPage />
              </PageTransition>
            }
          />

          <Route
            path="/events"
            element={
              <PageTransition>
                <Shell
                  title="Events"
                  subtitle="Free ESTIN club events — reserve one seat per event"
                >
                  <EventsListPage />
                </Shell>
              </PageTransition>
            }
          />
          <Route
            path="/events/:id"
            element={
              <PageTransition>
                <Shell title="Event Details" subtitle="Seat capacity, weather & instant QR ticket">
                  <EventDetailsPage />
                </Shell>
              </PageTransition>
            }
          />
          <Route
            path="/clubs"
            element={
              <PageTransition>
                <Shell title="ESTIN Clubs" subtitle="ByteCraft, Nexus, SOAI, LDC, ORIGO & RASA">
                  <ClubsPage />
                </Shell>
              </PageTransition>
            }
          />
          <Route
            path="/clubs/:slug"
            element={
              <PageTransition>
                <Shell title="Club" subtitle="Profile, events & milestones">
                  <ClubDetailPage />
                </Shell>
              </PageTransition>
            }
          />

          <Route
            path="/tickets"
            element={
              <RequireAuth>
                <PageTransition>
                  <Shell title="My Tickets" subtitle="Your personal EventCheck passes">
                    <MyTicketsPage />
                  </Shell>
                </PageTransition>
              </RequireAuth>
            }
          />
          <Route
            path="/organizer"
            element={
              <RequireRole roles={["ORGANIZER"]}>
                <PageTransition>
                  <Shell
                    title="Organizer Portal"
                    subtitle="Create events, manage quotas & view attendees"
                  >
                    <OrganizerDashboardPage />
                  </Shell>
                </PageTransition>
              </RequireRole>
            }
          />
          <Route
            path="/scanner"
            element={
              <RequireRole roles={["ORGANIZER"]}>
                <PageTransition>
                  <Shell title="Door Scanner" subtitle="Validate student QR tickets in real time">
                    <ScannerPage />
                  </Shell>
                </PageTransition>
              </RequireRole>
            }
          />
          <Route
            path="/dashboard"
            element={
              <RequireRole roles={["ORGANIZER", "ADMIN"]}>
                <PageTransition>
                  <Shell
                    title="Finance & Insights"
                    subtitle="Budgets, expenses in DZD & attendance analytics"
                  >
                    <DashboardPage />
                  </Shell>
                </PageTransition>
              </RequireRole>
            }
          />
          <Route
            path="/admin/clubs"
            element={
              <RequireRole roles={["ADMIN"]}>
                <PageTransition>
                  <Shell title="Clubs Overview" subtitle="Read-only summary of every ESTIN club">
                    <AdminClubsPage />
                  </Shell>
                </PageTransition>
              </RequireRole>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AnimatePresence>
    </>
  );
}
