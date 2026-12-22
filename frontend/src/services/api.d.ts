// TypeScript declaration for unified JS API facade
import type {
  AdminDashboard,
  Club,
  ClubDashboard,
  EventCreatePayload,
  EventDashboard,
  EventItem,
  EventReservationRow,
  EventType,
  ExpenseRecord,
  ScanResult,
  Ticket,
  TicketCategory,
  TokenResponse,
  User,
  WeatherResponse,
} from "../types/api";

export const USE_MOCK: boolean;
export function resetMockState(): void;

export interface DemoScanToken {
  ticket_id: number;
  event_title: string;
  club_id: number;
  club_name: string;
  participant_name: string;
  status: "VALID" | "USED";
  same_club: boolean;
  token: string;
}

export const api: {
  getHealth: () => Promise<{ status: string; service: string; database: string }>;
  authLogin: (email: string, password: string) => Promise<TokenResponse>;
  authRegister: (payload: {
    full_name: string;
    email: string;
    password: string;
    is_estin?: boolean;
    institution?: string;
  }) => Promise<TokenResponse>;
  authMe: () => Promise<User>;
  getClubs: () => Promise<Club[]>;
  getEvents: (params?: {
    club_id?: number;
    event_type?: EventType;
    upcoming_only?: boolean;
    q?: string;
  }) => Promise<EventItem[]>;
  getEvent: (eventId: number) => Promise<EventItem>;
  createEvent: (payload: EventCreatePayload) => Promise<EventItem>;
  createCategory: (
    eventId: number,
    payload: { name: string; quota: number },
  ) => Promise<TicketCategory>;
  updateCategory: (
    eventId: number,
    categoryId: number,
    payload: { name?: string; quota?: number },
  ) => Promise<TicketCategory>;
  reserveTicket: (eventId: number, categoryId: number) => Promise<Ticket>;
  getEventReservations: (eventId: number) => Promise<EventReservationRow[]>;
  getEventWeather: (eventId: number) => Promise<WeatherResponse>;
  getMyTickets: () => Promise<Ticket[]>;
  getTicket: (ticketId: number) => Promise<Ticket>;
  validateScan: (qrToken: string, eventId?: number) => Promise<ScanResult>;
  getEventExpenses: (eventId: number) => Promise<ExpenseRecord[]>;
  createEventExpense: (
    eventId: number,
    payload: { category: string; label: string; amount_dzd: string },
  ) => Promise<ExpenseRecord>;
  updateEventBudget: (eventId: number, budgetDzd: string) => Promise<EventItem>;
  getClubInsights: () => Promise<ClubDashboard>;
  getOverviewInsights: () => Promise<AdminDashboard>;
  getEventInsights: (eventId: number) => Promise<EventDashboard>;
  getDemoScanTokens: (clubId?: number | null) => DemoScanToken[];
};

export default api;
