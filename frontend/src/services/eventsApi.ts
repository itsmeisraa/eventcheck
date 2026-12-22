import type {
  Club,
  EventCreatePayload,
  EventItem,
  EventReservationRow,
  EventType,
  ExpenseRecord,
  Ticket,
  TicketCategory,
  WeatherResponse,
} from "../types/api";
import { api } from "./api";

export function listClubs(): Promise<Club[]> {
  return api.getClubs();
}

export function listEvents(params?: {
  club_id?: number;
  event_type?: EventType;
  upcoming_only?: boolean;
  q?: string;
}): Promise<EventItem[]> {
  return api.getEvents(params);
}

export function getEvent(eventId: number): Promise<EventItem> {
  return api.getEvent(eventId);
}

export function getEventWeather(eventId: number): Promise<WeatherResponse> {
  return api.getEventWeather(eventId);
}

export function createEvent(payload: EventCreatePayload): Promise<EventItem> {
  return api.createEvent(payload);
}

export function createCategory(
  eventId: number,
  payload: { name: string; quota: number },
): Promise<TicketCategory> {
  return api.createCategory(eventId, payload);
}

export function updateCategory(
  eventId: number,
  categoryId: number,
  payload: { name?: string; quota?: number },
): Promise<TicketCategory> {
  return api.updateCategory(eventId, categoryId, payload);
}

export function reserveTicket(eventId: number, categoryId: number): Promise<Ticket> {
  return api.reserveTicket(eventId, categoryId);
}

export function listEventReservations(eventId: number): Promise<EventReservationRow[]> {
  return api.getEventReservations(eventId);
}

export function listMyTickets(): Promise<Ticket[]> {
  return api.getMyTickets();
}

export function getEventExpenses(eventId: number): Promise<ExpenseRecord[]> {
  return api.getEventExpenses(eventId);
}

export function createEventExpense(
  eventId: number,
  payload: { category: string; label: string; amount_dzd: string },
): Promise<ExpenseRecord> {
  return api.createEventExpense(eventId, payload);
}

export function updateEventBudget(eventId: number, budgetDzd: string): Promise<EventItem> {
  return api.updateEventBudget(eventId, budgetDzd);
}
