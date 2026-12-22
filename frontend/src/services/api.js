// Unified EventCheck API layer.
// Switches cleanly between Mock Mode (VITE_USE_MOCK !== "false") and live API (VITE_API_BASE_URL).
// Money arrives and stays as DZD integer strings — never do float arithmetic on currency.

import { apiRequest, getStoredToken } from "./apiClient";
import { mockApi, resetMockState } from "./mock/mockApi.js";

const RAW_USE_MOCK = import.meta.env.VITE_USE_MOCK;
export const USE_MOCK = RAW_USE_MOCK === undefined ? true : RAW_USE_MOCK !== "false";

export { resetMockState };

function token() {
  return getStoredToken() || "";
}

export const api = {
  getHealth: () => (USE_MOCK ? mockApi.getHealth() : apiRequest("/health", { auth: false })),

  authLogin: (email, password) =>
    USE_MOCK
      ? mockApi.authLogin(email, password)
      : apiRequest("/auth/login", { method: "POST", body: { email, password }, auth: false }),

  authRegister: (payload) =>
    USE_MOCK
      ? mockApi.authRegister(payload)
      : apiRequest("/auth/register", { method: "POST", body: payload, auth: false }),

  authMe: () => (USE_MOCK ? mockApi.authMe(token()) : apiRequest("/auth/me")),

  getClubs: () => (USE_MOCK ? mockApi.getClubs() : apiRequest("/clubs", { auth: false })),

  getEvents: (params = {}) => {
    if (USE_MOCK) return mockApi.getEvents(params);
    const qs = new URLSearchParams();
    if (params.club_id) qs.set("club_id", String(params.club_id));
    if (params.event_type) qs.set("event_type", params.event_type);
    if (params.upcoming_only) qs.set("upcoming_only", "true");
    if (params.q && params.q.trim()) qs.set("q", params.q.trim());
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return apiRequest(`/events${suffix}`, { auth: false });
  },

  getEvent: (eventId) =>
    USE_MOCK ? mockApi.getEvent(eventId) : apiRequest(`/events/${eventId}`, { auth: false }),

  createEvent: (payload) =>
    USE_MOCK
      ? mockApi.createEvent(token(), payload)
      : apiRequest("/events", { method: "POST", body: payload }),

  createCategory: (eventId, payload) =>
    USE_MOCK
      ? mockApi.createCategory(token(), eventId, payload)
      : apiRequest(`/events/${eventId}/categories`, { method: "POST", body: payload }),

  updateCategory: (eventId, categoryId, payload) =>
    USE_MOCK
      ? mockApi.updateCategory(token(), eventId, categoryId, payload)
      : apiRequest(`/events/${eventId}/categories/${categoryId}`, { method: "PATCH", body: payload }),

  reserveTicket: (eventId, categoryId) =>
    USE_MOCK
      ? mockApi.reserveTicket(token(), eventId, categoryId)
      : apiRequest(`/events/${eventId}/reservations`, { method: "POST", body: { category_id: categoryId } }),

  getEventReservations: (eventId) =>
    USE_MOCK
      ? mockApi.getEventReservations(token(), eventId)
      : apiRequest(`/events/${eventId}/reservations`),

  getEventWeather: (eventId) =>
    USE_MOCK
      ? mockApi.getEventWeather(eventId)
      : apiRequest(`/events/${eventId}/weather`, { auth: false }),

  getMyTickets: () => (USE_MOCK ? mockApi.getMyTickets(token()) : apiRequest("/me/tickets")),

  getTicket: (ticketId) =>
    USE_MOCK ? mockApi.getTicket(token(), ticketId) : apiRequest(`/tickets/${ticketId}`),

  validateScan: (qrToken, eventId) =>
    USE_MOCK
      ? mockApi.validateScan(token(), qrToken, eventId)
      : apiRequest("/scan/validate", {
          method: "POST",
          body: eventId ? { token: qrToken, event_id: eventId } : { token: qrToken },
        }),

  getEventExpenses: (eventId) =>
    USE_MOCK ? mockApi.getEventExpenses(token(), eventId) : apiRequest(`/events/${eventId}/expenses`),

  createEventExpense: (eventId, payload) =>
    USE_MOCK
      ? mockApi.createEventExpense(token(), eventId, payload)
      : apiRequest(`/events/${eventId}/expenses`, { method: "POST", body: payload }),

  updateEventBudget: (eventId, budgetDzd) =>
    USE_MOCK
      ? mockApi.updateEventBudget(token(), eventId, budgetDzd)
      : apiRequest(`/events/${eventId}/budget`, { method: "PUT", body: { budget_dzd: String(budgetDzd) } }),

  getClubInsights: () =>
    USE_MOCK ? mockApi.getClubInsights(token()) : apiRequest("/insights/club"),

  getOverviewInsights: () =>
    USE_MOCK ? mockApi.getOverviewInsights(token()) : apiRequest("/insights/overview"),

  getEventInsights: (eventId) =>
    USE_MOCK ? mockApi.getEventInsights(token(), eventId) : apiRequest(`/insights/events/${eventId}`),

  getDemoScanTokens: (clubId) => (USE_MOCK ? mockApi.getDemoScanTokens(clubId) : []),
};

export default api;
