import type { AdminDashboard, ClubDashboard, EventDashboard } from "../types/api";
import { api } from "./api";

export function getAdminDashboard(): Promise<AdminDashboard> {
  return api.getOverviewInsights();
}

export function getClubDashboard(): Promise<ClubDashboard> {
  return api.getClubInsights();
}

export function getEventDashboard(eventId: number): Promise<EventDashboard> {
  return api.getEventInsights(eventId);
}
