import type { ReactNode } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { RequireAuth, RequireRole } from "./components/RouteGuards";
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

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route
        path="/events"
        element={
          <Shell title="Upcoming Events" subtitle="Free ESTIN club events — reserve your pass">
            <EventsListPage />
          </Shell>
        }
      />
      <Route
        path="/events/:id"
        element={
          <Shell title="Event Details">
            <EventDetailsPage />
          </Shell>
        }
      />
      <Route
        path="/clubs"
        element={
          <Shell title="ESTIN Clubs">
            <ClubsPage />
          </Shell>
        }
      />
      <Route
        path="/clubs/:slug"
        element={
          <Shell title="Club">
            <ClubDetailPage />
          </Shell>
        }
      />

      <Route
        path="/tickets"
        element={
          <RequireAuth>
            <Shell title="My Passes" subtitle="Your reserved event passes">
              <MyTicketsPage />
            </Shell>
          </RequireAuth>
        }
      />
      <Route
        path="/organizer"
        element={
          <RequireRole roles={["ORGANIZER"]}>
            <Shell title="Organizer Overview" subtitle="Create events and manage ticket categories">
              <OrganizerDashboardPage />
            </Shell>
          </RequireRole>
        }
      />
      <Route
        path="/scanner"
        element={
          <RequireRole roles={["ORGANIZER"]}>
            <Shell title="QR Scanner" subtitle="Validate participant passes at the entrance">
              <ScannerPage />
            </Shell>
          </RequireRole>
        }
      />
      <Route
        path="/dashboard"
        element={
          <RequireRole roles={["ORGANIZER", "ADMIN"]}>
            <Shell title="Dashboard">
              <DashboardPage />
            </Shell>
          </RequireRole>
        }
      />
      <Route
        path="/admin/clubs"
        element={
          <RequireRole roles={["ADMIN"]}>
            <Shell title="Clubs Overview">
              <AdminClubsPage />
            </Shell>
          </RequireRole>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
