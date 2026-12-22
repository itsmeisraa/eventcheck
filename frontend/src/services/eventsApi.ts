import type {
  Club,
  EventCreatePayload,
  EventItem,
  EventReservationRow,
  EventType,
  Ticket,
  TicketCategory,
  WeatherResponse,
} from "../types/api";
import { apiRequest } from "./apiClient";

export function listClubs(): Promise<Club[]> {
  return apiRequest<Club[]>("/clubs", { auth: false });
}

export function listEvents(params?: {
  club_id?: number;
  event_type?: EventType;
  upcoming_only?: boolean;
  q?: string;
}): Promise<EventItem[]> {
  const qs = new URLSearchParams();
  if (params?.club_id) qs.set("club_id", String(params.club_id));
  if (params?.event_type) qs.set("event_type", params.event_type);
  if (params?.upcoming_only) qs.set("upcoming_only", "true");
  if (params?.q?.trim()) qs.set("q", params.q.trim());
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return apiRequest<EventItem[]>(`/events${suffix}`, { auth: false });
}

export function getEvent(eventId: number): Promise<EventItem> {
  return apiRequest<EventItem>(`/events/${eventId}`, { auth: false });
}

export function getEventWeather(eventId: number): Promise<WeatherResponse> {
  return apiRequest<WeatherResponse>(`/events/${eventId}/weather`, { auth: false });
}

export function createEvent(payload: EventCreatePayload): Promise<EventItem> {
  return apiRequest<EventItem>("/events", {
    method: "POST",
    body: payload,
  });
}

export function createCategory(
  eventId: number,
  payload: { name: string; quota: number },
): Promise<TicketCategory> {
  return apiRequest<TicketCategory>(`/events/${eventId}/categories`, {
    method: "POST",
    body: payload,
  });
}

export function updateCategory(
  eventId: number,
  categoryId: number,
  payload: { name?: string; quota?: number },
): Promise<TicketCategory> {
  return apiRequest<TicketCategory>(`/events/${eventId}/categories/${categoryId}`, {
    method: "PATCH",
    body: payload,
  });
}

export function reserveTicket(eventId: number, categoryId: number): Promise<Ticket> {
  return apiRequest<Ticket>(`/events/${eventId}/reservations`, {
    method: "POST",
    body: { category_id: categoryId },
  });
}

export function listEventReservations(eventId: number): Promise<EventReservationRow[]> {
  return apiRequest<EventReservationRow[]>(`/events/${eventId}/reservations`);
}

export function listMyTickets(): Promise<Ticket[]> {
  return apiRequest<Ticket[]>("/me/tickets");
}
