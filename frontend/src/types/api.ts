export type UserRole = "PARTICIPANT" | "ORGANIZER" | "ADMIN";
export type EventType = "HACKATHON" | "CTF" | "DATATHON" | "TRIP" | "HIKE" | "OTHER";
export type TicketStatus = "VALID" | "USED";
export type ExpenseCategory =
  "Logistics" | "Catering" | "Equipment" | "Communication" | "Prizes" | "Transport";

export interface ClubBrief {
  id: number;
  name: string;
  slug: string;
  color: string;
}

export interface Club extends ClubBrief {
  description: string;
}

export interface User {
  id: number;
  full_name: string;
  email: string;
  role: UserRole;
  club_id: number | null;
  club: ClubBrief | null;
  is_estin?: boolean;
  institution?: string | null;
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  user: User;
}

export interface TicketCategory {
  id: number;
  event_id: number;
  name: string;
  quota: number;
  reserved_count: number;
  remaining: number;
  created_at: string;
}

export interface EventItem {
  id: number;
  club_id: number;
  title: string;
  description: string;
  event_type: EventType;
  venue: string;
  starts_at: string;
  ends_at: string | null;
  is_outdoor: boolean;
  open_to_external?: boolean;
  is_featured?: boolean;
  budget_dzd?: string;
  spent_dzd?: string;
  latitude: number | null;
  longitude: number | null;
  created_by: number | null;
  created_at: string;
  club: Club;
  categories: TicketCategory[];
  total_quota: number;
  total_reserved: number;
  total_remaining: number;
}

export interface EventCreatePayload {
  title: string;
  description?: string;
  event_type: EventType;
  venue: string;
  starts_at: string;
  ends_at?: string | null;
  is_outdoor: boolean;
  open_to_external?: boolean;
  budget_dzd?: string;
  latitude?: number | null;
  longitude?: number | null;
}

export interface Ticket {
  id: number;
  event_id: number;
  category_id: number;
  participant_id: number;
  token_id: string;
  qr_token: string | null;
  status: TicketStatus;
  issued_at: string;
  used_at: string | null;
  event_title: string;
  event_venue: string;
  event_starts_at: string;
  event_type: EventType;
  club_id: number;
  club_name: string;
  club_color: string;
  category_name: string;
}

export interface EventReservationRow {
  ticket_id: number;
  event_id: number;
  category_id: number;
  category_name: string;
  participant_id: number;
  participant_name: string;
  participant_email: string;
  is_estin?: boolean;
  institution?: string | null;
  status: TicketStatus;
  issued_at: string;
  used_at: string | null;
}

export interface ScanResult {
  code: "ACCEPTED";
  message: string;
  ticket_id: number;
  event_id: number;
  event_title: string;
  category_name: string;
  participant_name: string;
  participant_email: string;
  status: TicketStatus;
  used_at: string;
  scanned_by: number;
}

export interface WeatherForecast {
  date: string;
  temperature_max_c: number;
  temperature_min_c: number;
  precipitation_probability_pct: number | null;
  wind_speed_max_kmh: number | null;
  weather_code: number | null;
  condition: string;
}

export interface WeatherResponse {
  eligible: boolean;
  available: boolean;
  cached: boolean;
  message: string;
  forecast: WeatherForecast | null;
}

export interface ExpenseRecord {
  id: number;
  event_id: number;
  category: string;
  label: string;
  amount_dzd: string;
  recorded_at: string;
  recorded_by: number;
}

export interface CategorySpendRow {
  category: string;
  amount_dzd: string;
}

export interface MonthlySpendRow {
  month: string;
  spent_dzd: string;
  budget_dzd: string;
}

export interface EventFinanceRow {
  event_id: number;
  title: string;
  event_type: EventType;
  club_id?: number;
  club_name?: string;
  starts_at: string;
  venue: string;
  reservations: number;
  checkins: number;
  remaining_quota: number;
  budget_dzd: string;
  spent_dzd: string;
  over_budget: boolean;
}

export interface AttendanceHeatmapCell {
  event_type: EventType;
  club_name: string;
  reservations: number;
  checkins: number;
  rate_pct: number;
}

export interface DashboardTotals {
  events: number;
  participants: number;
  reservations: number;
  checkins: number;
  total_budget_dzd?: string;
  total_spent_dzd?: string;
  avg_cost_per_attendee_dzd?: string;
}

export interface ClubDashboardRow {
  club_id: number;
  club_name: string;
  club_color: string;
  events: number;
  participants: number;
  reservations: number;
  checkins: number;
  budget_dzd?: string;
  spent_dzd?: string;
  over_budget?: boolean;
}

export interface AdminDashboard {
  scope: "all";
  totals: DashboardTotals;
  clubs: ClubDashboardRow[];
  spend_by_category?: CategorySpendRow[];
  monthly_spend?: MonthlySpendRow[];
  events_finance?: EventFinanceRow[];
  heatmap?: AttendanceHeatmapCell[];
}

export interface EventDashboardRow {
  event_id: number;
  title: string;
  event_type?: EventType;
  starts_at: string;
  venue: string;
  reservations: number;
  checkins: number;
  remaining_quota: number;
  budget_dzd?: string;
  spent_dzd?: string;
  over_budget?: boolean;
}

export interface ClubDashboard {
  scope: "club";
  club_id: number;
  club_name: string;
  totals: DashboardTotals;
  events: EventDashboardRow[];
  spend_by_category?: CategorySpendRow[];
  monthly_spend?: MonthlySpendRow[];
  heatmap?: AttendanceHeatmapCell[];
}

export interface CategoryDashboardRow {
  category_id: number;
  name: string;
  quota: number;
  reserved_count: number;
  remaining: number;
}

export interface EventDashboard {
  event_id: number;
  title: string;
  budget_dzd?: string;
  spent_dzd?: string;
  over_budget?: boolean;
  totals: DashboardTotals;
  categories: CategoryDashboardRow[];
  expenses?: ExpenseRecord[];
  spend_by_category?: CategorySpendRow[];
}
