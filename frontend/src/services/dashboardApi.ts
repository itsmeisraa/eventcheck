import { apiRequest } from "./apiClient";
import type { AdminDashboard, ClubDashboard, EventDashboard } from "../types/api";

export function getAdminDashboard(): Promise<AdminDashboard> {
  return apiRequest<AdminDashboard>("/dashboard/admin");
}

export function getClubDashboard(): Promise<ClubDashboard> {
  return apiRequest<ClubDashboard>("/dashboard/club");
}

export function getEventDashboard(eventId: number): Promise<EventDashboard> {
  return apiRequest<EventDashboard>(`/dashboard/events/${eventId}`);
}
