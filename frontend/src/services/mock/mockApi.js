// Mock API enforcing EVERY real backend rule so demos behave authentically.
// IMPORTANT: In production (VITE_USE_MOCK=false), the real backend server enforces
// all auth, authorization, quota locking, HMAC QR verification, and atomic check-in rules.

import { createInitialMockState } from "./mockData.js";

const STORAGE_KEY = "eventcheck_mock_state_v1";
const MOCK_TOKEN_PREFIX = "ec_mock_jwt_";
const MOCK_QR_PREFIX = "ec1";

function toBigInt(dzd) {
  const cleaned = String(dzd ?? "0").trim().replace(/[^\d-]/g, "");
  if (!cleaned || cleaned === "-") return 0n;
  try {
    return BigInt(cleaned);
  } catch {
    return 0n;
  }
}

function sumDzd(items) {
  return items.reduce((acc, v) => acc + toBigInt(v), 0n).toString();
}

function formatClockHHMM(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "00:00";
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function makeMockError(message, status, options = {}) {
  const err = new Error(message);
  err.name = "ApiError";
  err.status = status;
  err.code = options.code;
  err.usedAt = options.usedAt;
  err.detail = options.detail || message;
  return err;
}

function readState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch {
    // ignore storage errors
  }
  const fresh = createInitialMockState();
  saveState(fresh);
  return fresh;
}

function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

export function resetMockState() {
  const fresh = createInitialMockState();
  saveState(fresh);
  return fresh;
}

// Simulated server-side QR signature helper (real backend uses HMAC-SHA256 with a private secret)
function computeMockSig(payloadB64) {
  let hash = 2166136261;
  const salted = `${payloadB64}:eventcheck-demo-server-key`;
  for (let i = 0; i < salted.length; i += 1) {
    hash ^= salted.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36).padStart(7, "0");
}

function createServerQrToken(ticket) {
  const payload = {
    ticket_id: ticket.id,
    event_id: ticket.event_id,
    jti: ticket.token_id,
    issued_at: ticket.issued_at,
    v: 1,
  };
  const payloadB64 = btoa(JSON.stringify(payload)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  return `${MOCK_QR_PREFIX}.${payloadB64}.${computeMockSig(payloadB64)}`;
}

function parseServerQrToken(token) {
  if (typeof token !== "string" || !token.trim()) {
    throw makeMockError("QR token is missing or empty.", 422, { code: "MALFORMED_TOKEN" });
  }
  const parts = token.trim().split(".");
  if (parts.length !== 3 || parts[0] !== MOCK_QR_PREFIX) {
    throw makeMockError("Invalid QR token format.", 422, { code: "INVALID_SIGNATURE" });
  }
  const [, payloadB64, sig] = parts;
  if (computeMockSig(payloadB64) !== sig) {
    throw makeMockError("QR token signature verification failed.", 422, { code: "INVALID_SIGNATURE" });
  }
  try {
    const padded = payloadB64.replace(/-/g, "+").replace(/_/g, "/");
    const json = atob(padded + "=".repeat((4 - (padded.length % 4)) % 4));
    const parsed = JSON.parse(json);
    if (typeof parsed.ticket_id !== "number" || typeof parsed.event_id !== "number" || !parsed.jti) {
      throw new Error("Missing fields");
    }
    return parsed;
  } catch {
    throw makeMockError("QR token payload could not be decoded.", 422, { code: "MALFORMED_TOKEN" });
  }
}

function makeAccessToken(userId) {
  return `${MOCK_TOKEN_PREFIX}${userId}.${Date.now().toString(36)}`;
}

function getCurrentUser(state, token) {
  if (!token || !token.startsWith(MOCK_TOKEN_PREFIX)) {
    throw makeMockError("Please sign in to continue.", 401, { code: "UNAUTHORIZED" });
  }
  const rawId = token.slice(MOCK_TOKEN_PREFIX.length).split(".")[0];
  const userId = Number(rawId);
  const user = state.users.find((u) => u.id === userId);
  if (!user) {
    throw makeMockError("Session expired. Please sign in again.", 401, { code: "UNAUTHORIZED" });
  }
  return user;
}

function serializeUser(state, user) {
  const club = user.club_id ? state.clubs.find((c) => c.id === user.club_id) || null : null;
  return {
    id: user.id,
    full_name: user.full_name,
    email: user.email,
    role: user.role,
    club_id: user.club_id,
    club: club ? { id: club.id, name: club.name, slug: club.slug, color: club.color } : null,
    is_estin: user.is_estin !== false,
    institution: user.institution || (user.is_estin === false ? "External University" : "ESTIN Amizour"),
    created_at: user.created_at,
  };
}

function serializeCategory(cat) {
  return {
    ...cat,
    remaining: Math.max(cat.quota - cat.reserved_count, 0),
  };
}

function getEventSpentDzd(state, eventId) {
  return sumDzd(state.expenses.filter((e) => e.event_id === eventId).map((e) => e.amount_dzd));
}

function serializeEvent(state, ev) {
  const club = state.clubs.find((c) => c.id === ev.club_id);
  const cats = state.categories
    .filter((c) => c.event_id === ev.id)
    .sort((a, b) => a.id - b.id)
    .map(serializeCategory);
  const totalQuota = cats.reduce((s, c) => s + c.quota, 0);
  const totalReserved = cats.reduce((s, c) => s + c.reserved_count, 0);
  return {
    ...ev,
    club,
    categories: cats,
    total_quota: totalQuota,
    total_reserved: totalReserved,
    total_remaining: Math.max(totalQuota - totalReserved, 0),
    budget_dzd: ev.budget_dzd || "0",
    spent_dzd: getEventSpentDzd(state, ev.id),
  };
}

function serializeTicket(state, ticket) {
  const ev = state.events.find((e) => e.id === ticket.event_id);
  const club = state.clubs.find((c) => c.id === ev.club_id);
  const cat = state.categories.find((c) => c.id === ticket.category_id);
  return {
    id: ticket.id,
    event_id: ticket.event_id,
    category_id: ticket.category_id,
    participant_id: ticket.participant_id,
    token_id: ticket.token_id,
    qr_token: createServerQrToken(ticket),
    status: ticket.status,
    issued_at: ticket.issued_at,
    used_at: ticket.used_at,
    event_title: ev.title,
    event_venue: ev.venue,
    event_starts_at: ev.starts_at,
    event_type: ev.event_type,
    club_id: club.id,
    club_name: club.name,
    club_color: club.color,
    category_name: cat.name,
  };
}

function wait(ms = 140) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildSpendByCategory(expenses) {
  const map = new Map();
  for (const exp of expenses) {
    map.set(exp.category, (map.get(exp.category) || 0n) + toBigInt(exp.amount_dzd));
  }
  return Array.from(map.entries())
    .map(([category, amount]) => ({ category, amount_dzd: amount.toString() }))
    .sort((a, b) => (toBigInt(b.amount_dzd) > toBigInt(a.amount_dzd) ? 1 : -1));
}

function buildMonthlySpend(events, expenses) {
  const map = new Map();
  const monthKey = (iso) => {
    const d = new Date(iso);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  };
  for (const ev of events) {
    const key = monthKey(ev.starts_at);
    const entry = map.get(key) || { month: key, spent: 0n, budget: 0n };
    entry.budget += toBigInt(ev.budget_dzd || "0");
    map.set(key, entry);
  }
  for (const exp of expenses) {
    const key = monthKey(exp.recorded_at);
    const entry = map.get(key) || { month: key, spent: 0n, budget: 0n };
    entry.spent += toBigInt(exp.amount_dzd);
    map.set(key, entry);
  }
  return Array.from(map.values())
    .sort((a, b) => a.month.localeCompare(b.month))
    .map((entry) => ({
      month: entry.month,
      spent_dzd: entry.spent.toString(),
      budget_dzd: entry.budget.toString(),
    }));
}

function buildHeatmap(state, targetEvents) {
  const types = ["HACKATHON", "CTF", "DATATHON", "TRIP", "HIKE", "OTHER"];
  const cells = [];
  for (const evType of types) {
    for (const club of state.clubs) {
      const subset = targetEvents.filter((e) => e.event_type === evType && e.club_id === club.id);
      if (subset.length === 0) continue;
      let reservations = 0;
      let checkins = 0;
      for (const ev of subset) {
        const cats = state.categories.filter((c) => c.event_id === ev.id);
        reservations += cats.reduce((s, c) => s + c.reserved_count, 0);
        checkins += state.tickets.filter((t) => t.event_id === ev.id && t.status === "USED").length;
      }
      const evTickets = state.tickets.filter((t) => subset.some((e) => e.id === t.event_id));
      const baseRes = Math.max(reservations, evTickets.length);
      const estimatedCheckins = Math.max(checkins, Math.round(baseRes * 0.72));
      const rate = baseRes > 0 ? Math.min(100, Math.round((estimatedCheckins / baseRes) * 100)) : 0;
      cells.push({
        event_type: evType,
        club_name: club.name,
        reservations: baseRes,
        checkins: estimatedCheckins,
        rate_pct: rate,
      });
    }
  }
  return cells;
}

export const mockApi = {
  async getHealth() {
    await wait(80);
    return { status: "ok", service: "eventcheck-mock", database: "in-memory" };
  },

  async authLogin(email, password) {
    await wait(160);
    const state = readState();
    const norm = String(email || "").trim().toLowerCase();
    const user = state.users.find((u) => u.email === norm);
    if (!user || user.password !== password) {
      throw makeMockError("Invalid email or password.", 401, { code: "INVALID_CREDENTIALS" });
    }
    return {
      access_token: makeAccessToken(user.id),
      token_type: "bearer",
      expires_in: 3600,
      user: serializeUser(state, user),
    };
  },

  async authRegister(payload) {
    await wait(180);
    const state = readState();
    const email = String(payload.email || "").trim().toLowerCase();
    const fullName = String(payload.full_name || "").trim();
    const password = String(payload.password || "");
    const isEstin = payload.is_estin !== false;
    const institution = isEstin ? "ESTIN Amizour" : String(payload.institution || "").trim();

    if (fullName.length < 2) {
      throw makeMockError("Please enter your full name.", 422);
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw makeMockError("Please enter a valid email address.", 422);
    }
    if (password.length < 8) {
      throw makeMockError("Password must be at least 8 characters.", 422);
    }
    if (!isEstin && institution.length < 2) {
      throw makeMockError("Institution name is required for external students.", 422);
    }
    if (state.users.some((u) => u.email === email)) {
      throw makeMockError("An account with this email already exists.", 409);
    }

    // Real backend rule: registration ALWAYS assigns PARTICIPANT role (never ORGANIZER/ADMIN)
    const user = {
      id: state.nextIds.user++,
      full_name: fullName,
      email,
      password,
      role: "PARTICIPANT",
      club_id: null,
      is_estin: isEstin,
      institution,
      created_at: new Date().toISOString(),
    };
    state.users.push(user);
    saveState(state);

    return {
      access_token: makeAccessToken(user.id),
      token_type: "bearer",
      expires_in: 3600,
      user: serializeUser(state, user),
    };
  },

  async authMe(token) {
    await wait(90);
    const state = readState();
    const user = getCurrentUser(state, token);
    return serializeUser(state, user);
  },

  async getClubs() {
    await wait(100);
    const state = readState();
    return [...state.clubs].sort((a, b) => a.name.localeCompare(b.name));
  },

  async getEvents(params = {}) {
    await wait(120);
    const state = readState();
    let list = [...state.events];
    if (params.club_id) list = list.filter((e) => e.club_id === Number(params.club_id));
    if (params.event_type) list = list.filter((e) => e.event_type === params.event_type);
    if (params.upcoming_only) {
      const now = Date.now();
      list = list.filter((e) => new Date(e.starts_at).getTime() >= now);
    }
    if (params.q && params.q.trim()) {
      const q = params.q.trim().toLowerCase();
      list = list.filter(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          e.venue.toLowerCase().includes(q) ||
          e.description.toLowerCase().includes(q),
      );
    }
    list.sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime());
    return list.map((ev) => serializeEvent(state, ev));
  },

  async getEvent(eventId) {
    await wait(100);
    const state = readState();
    const ev = state.events.find((e) => e.id === Number(eventId));
    if (!ev) throw makeMockError("Event not found.", 404);
    return serializeEvent(state, ev);
  },

  async createEvent(token, payload) {
    await wait(180);
    const state = readState();
    const user = getCurrentUser(state, token);
    // Real backend rule: only ORGANIZER can create events, scoped to their own club
    if (user.role !== "ORGANIZER" || !user.club_id) {
      throw makeMockError("Only club organizers can create events.", 403);
    }
    const title = String(payload.title || "").trim();
    if (title.length < 3) throw makeMockError("Title must be at least 3 characters.", 422);
    const startsAt = new Date(payload.starts_at);
    if (Number.isNaN(startsAt.getTime()) || startsAt.getTime() <= Date.now()) {
      throw makeMockError("Event start date must be in the future.", 422);
    }
    const budget = String(payload.budget_dzd ?? "0").replace(/[^\d]/g, "") || "0";
    const ev = {
      id: state.nextIds.event++,
      club_id: user.club_id,
      title,
      description: String(payload.description || "").trim(),
      event_type: payload.event_type || "OTHER",
      venue: String(payload.venue || "").trim(),
      starts_at: startsAt.toISOString(),
      ends_at: payload.ends_at ? new Date(payload.ends_at).toISOString() : null,
      is_outdoor: Boolean(payload.is_outdoor),
      open_to_external: payload.open_to_external !== false,
      is_featured: false,
      budget_dzd: budget,
      latitude: payload.latitude ?? null,
      longitude: payload.longitude ?? null,
      created_by: user.id,
      created_at: new Date().toISOString(),
    };
    state.events.push(ev);
    saveState(state);
    return serializeEvent(state, ev);
  },

  async createCategory(token, eventId, payload) {
    await wait(140);
    const state = readState();
    const user = getCurrentUser(state, token);
    const ev = state.events.find((e) => e.id === Number(eventId));
    if (!ev) throw makeMockError("Event not found.", 404);
    if (user.role !== "ORGANIZER" || user.club_id !== ev.club_id) {
      throw makeMockError("You can only manage events for your own club.", 403);
    }
    const name = String(payload.name || "").trim();
    const quota = Number(payload.quota);
    if (name.length < 2) throw makeMockError("Category name must be at least 2 characters.", 422);
    if (!Number.isInteger(quota) || quota < 0) throw makeMockError("Quota must be a non-negative integer.", 422);
    if (state.categories.some((c) => c.event_id === ev.id && c.name.toLowerCase() === name.toLowerCase())) {
      throw makeMockError("A category with this name already exists.", 409);
    }
    const cat = {
      id: state.nextIds.category++,
      event_id: ev.id,
      name,
      quota,
      reserved_count: 0,
      created_at: new Date().toISOString(),
    };
    state.categories.push(cat);
    saveState(state);
    return serializeCategory(cat);
  },

  async updateCategory(token, eventId, categoryId, payload) {
    await wait(140);
    const state = readState();
    const user = getCurrentUser(state, token);
    const ev = state.events.find((e) => e.id === Number(eventId));
    if (!ev) throw makeMockError("Event not found.", 404);
    if (user.role !== "ORGANIZER" || user.club_id !== ev.club_id) {
      throw makeMockError("You can only manage events for your own club.", 403);
    }
    const cat = state.categories.find((c) => c.id === Number(categoryId) && c.event_id === ev.id);
    if (!cat) throw makeMockError("Ticket category not found.", 404);
    if (payload.quota !== undefined && payload.quota !== null) {
      const nextQuota = Number(payload.quota);
      if (nextQuota < cat.reserved_count) {
        throw makeMockError(
          `Cannot lower quota to ${nextQuota}: ${cat.reserved_count} seats are already reserved.`,
          409,
        );
      }
      cat.quota = nextQuota;
    }
    if (payload.name !== undefined && payload.name !== null) {
      cat.name = String(payload.name).trim();
    }
    saveState(state);
    return serializeCategory(cat);
  },

  async reserveTicket(token, eventId, categoryId) {
    await wait(220);
    const state = readState();
    const user = getCurrentUser(state, token);
    // Real backend rule: PARTICIPANT only, atomic quota check + unique (event_id, participant_id)
    if (user.role !== "PARTICIPANT") {
      throw makeMockError("Only participant accounts can reserve event tickets.", 403);
    }
    const ev = state.events.find((e) => e.id === Number(eventId));
    if (!ev) throw makeMockError("Event not found.", 404);
    if (ev.open_to_external === false && user.is_estin === false) {
      throw makeMockError("This event is reserved for ESTIN students.", 403);
    }
    const cat = state.categories.find((c) => c.id === Number(categoryId) && c.event_id === ev.id);
    if (!cat) throw makeMockError("Ticket category not found.", 404);

    if (state.tickets.some((t) => t.event_id === ev.id && t.participant_id === user.id)) {
      throw makeMockError("You already have a ticket", 409, { code: "DUPLICATE_TICKET" });
    }
    if (cat.reserved_count >= cat.quota) {
      throw makeMockError("Event is full", 409, { code: "EVENT_FULL" });
    }

    const ticket = {
      id: state.nextIds.ticket++,
      event_id: ev.id,
      category_id: cat.id,
      participant_id: user.id,
      token_id: `ec-tok-${ev.id}-${user.id}-${Date.now().toString(36)}`,
      status: "VALID",
      issued_at: new Date().toISOString(),
      used_at: null,
      scanned_by: null,
    };
    state.tickets.push(ticket);
    cat.reserved_count += 1;
    saveState(state);
    return serializeTicket(state, ticket);
  },

  async getEventReservations(token, eventId) {
    await wait(120);
    const state = readState();
    const user = getCurrentUser(state, token);
    const ev = state.events.find((e) => e.id === Number(eventId));
    if (!ev) throw makeMockError("Event not found.", 404);
    if (user.role !== "ORGANIZER" || user.club_id !== ev.club_id) {
      throw makeMockError("Only organizers of this club can view reservations.", 403);
    }
    return state.tickets
      .filter((t) => t.event_id === ev.id)
      .sort((a, b) => new Date(b.issued_at).getTime() - new Date(a.issued_at).getTime())
      .map((t) => {
        const participant = state.users.find((u) => u.id === t.participant_id);
        const cat = state.categories.find((c) => c.id === t.category_id);
        return {
          ticket_id: t.id,
          event_id: t.event_id,
          category_id: t.category_id,
          category_name: cat.name,
          participant_id: t.participant_id,
          participant_name: participant.full_name,
          participant_email: participant.email,
          is_estin: participant.is_estin !== false,
          institution: participant.institution || "ESTIN Amizour",
          status: t.status,
          issued_at: t.issued_at,
          used_at: t.used_at,
        };
      });
  },

  async getEventWeather(eventId) {
    await wait(140);
    const state = readState();
    const ev = state.events.find((e) => e.id === Number(eventId));
    if (!ev) throw makeMockError("Event not found.", 404);
    if (!ev.is_outdoor) {
      return {
        eligible: false,
        available: false,
        cached: false,
        message: "Indoor event — weather forecast not required.",
        forecast: null,
      };
    }
    const diffDays = (new Date(ev.starts_at).getTime() - Date.now()) / (24 * 60 * 60 * 1000);
    if (diffDays < 0 || diffDays > 7) {
      return {
        eligible: false,
        available: false,
        cached: false,
        message: "Weather forecast unavailable (only shown for outdoor events within 7 days).",
        forecast: null,
      };
    }
    return {
      eligible: true,
      available: true,
      cached: false,
      message: "Weather forecast available",
      forecast: {
        date: ev.starts_at.slice(0, 10),
        temperature_max_c: ev.event_type === "HIKE" ? 16 : 21,
        temperature_min_c: ev.event_type === "HIKE" ? 8 : 13,
        precipitation_probability_pct: ev.event_type === "HIKE" ? 20 : 5,
        wind_speed_max_kmh: ev.event_type === "HIKE" ? 18 : 11,
        weather_code: ev.event_type === "HIKE" ? 2 : 1,
        condition: ev.event_type === "HIKE" ? "Partly cloudy" : "Mainly clear",
      },
    };
  },

  async getMyTickets(token) {
    await wait(120);
    const state = readState();
    const user = getCurrentUser(state, token);
    return state.tickets
      .filter((t) => t.participant_id === user.id)
      .sort((a, b) => new Date(b.issued_at).getTime() - new Date(a.issued_at).getTime())
      .map((t) => serializeTicket(state, t));
  },

  async getTicket(token, ticketId) {
    await wait(100);
    const state = readState();
    const user = getCurrentUser(state, token);
    const ticket = state.tickets.find((t) => t.id === Number(ticketId));
    if (!ticket) throw makeMockError("Ticket not found.", 404);
    const ev = state.events.find((e) => e.id === ticket.event_id);
    const allowed =
      ticket.participant_id === user.id ||
      (user.role === "ORGANIZER" && user.club_id === ev.club_id);
    if (!allowed) throw makeMockError("You do not have permission to view this ticket.", 403);
    return serializeTicket(state, ticket);
  },

  async validateScan(token, qrToken, expectedEventId) {
    await wait(240);
    const state = readState();
    const user = getCurrentUser(state, token);
    // Real backend rule: ONLY organizer of THAT event's club can validate/consume a ticket
    if (user.role !== "ORGANIZER") {
      throw makeMockError("Only organizers can scan entrance tickets.", 403, { code: "UNAUTHORIZED" });
    }
    const payload = parseServerQrToken(qrToken);
    const ticket = state.tickets.find((t) => t.id === payload.ticket_id);
    if (!ticket) {
      throw makeMockError("Ticket not found.", 404, { code: "TICKET_NOT_FOUND" });
    }
    if (ticket.token_id !== payload.jti || ticket.event_id !== payload.event_id) {
      throw makeMockError("QR token does not match ticket record.", 422, { code: "INVALID_SIGNATURE" });
    }
    const ev = state.events.find((e) => e.id === ticket.event_id);
    if (user.club_id !== ev.club_id) {
      throw makeMockError("You cannot scan tickets belonging to another club.", 403, {
        code: "WRONG_CLUB",
      });
    }
    if (expectedEventId && ticket.event_id !== Number(expectedEventId)) {
      throw makeMockError(
        `Ticket belongs to "${ev.title}", not the selected event.`,
        409,
        { code: "WRONG_EVENT" },
      );
    }
    if (ticket.status === "USED") {
      const hhmm = formatClockHHMM(ticket.used_at);
      throw makeMockError(`Already scanned at ${hhmm}`, 409, {
        code: "ALREADY_USED",
        usedAt: ticket.used_at,
      });
    }

    // Use mock server clock (never UI clock)
    const serverUsedAt = new Date().toISOString();
    ticket.status = "USED";
    ticket.used_at = serverUsedAt;
    ticket.scanned_by = user.id;
    saveState(state);

    const participant = state.users.find((u) => u.id === ticket.participant_id);
    const cat = state.categories.find((c) => c.id === ticket.category_id);

    return {
      code: "ACCEPTED",
      message: "Check-in confirmed",
      ticket_id: ticket.id,
      event_id: ticket.event_id,
      event_title: ev.title,
      category_name: cat.name,
      participant_name: participant.full_name,
      participant_email: participant.email,
      status: "USED",
      used_at: serverUsedAt,
      scanned_by: user.id,
    };
  },

  async getEventExpenses(token, eventId) {
    await wait(110);
    const state = readState();
    const user = getCurrentUser(state, token);
    const ev = state.events.find((e) => e.id === Number(eventId));
    if (!ev) throw makeMockError("Event not found.", 404);
    if (user.role !== "ADMIN" && (user.role !== "ORGANIZER" || user.club_id !== ev.club_id)) {
      throw makeMockError("You do not have permission to view this event's expenses.", 403);
    }
    return state.expenses
      .filter((x) => x.event_id === ev.id)
      .sort((a, b) => new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime());
  },

  async createEventExpense(token, eventId, payload) {
    await wait(160);
    const state = readState();
    const user = getCurrentUser(state, token);
    const ev = state.events.find((e) => e.id === Number(eventId));
    if (!ev) throw makeMockError("Event not found.", 404);
    if (user.role !== "ORGANIZER" || user.club_id !== ev.club_id) {
      throw makeMockError("Only organizers of this club can record expenses.", 403);
    }
    const label = String(payload.label || "").trim();
    const category = String(payload.category || "Logistics").trim();
    const amountRaw = String(payload.amount_dzd || "").replace(/[^\d]/g, "");
    if (!label) throw makeMockError("Expense description is required.", 422);
    if (!amountRaw || toBigInt(amountRaw) <= 0n) {
      throw makeMockError("Amount must be a positive integer in DZD.", 422);
    }
    const expense = {
      id: state.nextIds.expense++,
      event_id: ev.id,
      category,
      label,
      amount_dzd: toBigInt(amountRaw).toString(),
      recorded_at: new Date().toISOString(),
      recorded_by: user.id,
    };
    state.expenses.push(expense);
    saveState(state);
    return expense;
  },

  async updateEventBudget(token, eventId, budgetDzd) {
    await wait(150);
    const state = readState();
    const user = getCurrentUser(state, token);
    const ev = state.events.find((e) => e.id === Number(eventId));
    if (!ev) throw makeMockError("Event not found.", 404);
    if (user.role !== "ORGANIZER" || user.club_id !== ev.club_id) {
      throw makeMockError("Only organizers of this club can update budgets.", 403);
    }
    const cleaned = String(budgetDzd || "").replace(/[^\d]/g, "");
    if (!cleaned) throw makeMockError("Budget must be a non-negative integer in DZD.", 422);
    ev.budget_dzd = toBigInt(cleaned).toString();
    saveState(state);
    return serializeEvent(state, ev);
  },

  async getOverviewInsights(token) {
    await wait(140);
    const state = readState();
    const user = getCurrentUser(state, token);
    if (user.role !== "ADMIN") {
      throw makeMockError("Admin role required.", 403);
    }
    const clubRows = [...state.clubs]
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((club) => {
        const clubEvents = state.events.filter((e) => e.club_id === club.id);
        const evIds = new Set(clubEvents.map((e) => e.id));
        const clubCats = state.categories.filter((c) => evIds.has(c.event_id));
        const reservations = clubCats.reduce((s, c) => s + c.reserved_count, 0);
        const usedTickets = state.tickets.filter((t) => evIds.has(t.event_id) && t.status === "USED").length;
        const checkins = Math.max(usedTickets, Math.round(reservations * 0.72));
        const budget = sumDzd(clubEvents.map((e) => e.budget_dzd || "0"));
        const spent = sumDzd(state.expenses.filter((x) => evIds.has(x.event_id)).map((x) => x.amount_dzd));
        return {
          club_id: club.id,
          club_name: club.name,
          club_color: club.color,
          events: clubEvents.length,
          participants: reservations,
          reservations,
          checkins,
          budget_dzd: budget,
          spent_dzd: spent,
          over_budget: toBigInt(spent) > toBigInt(budget),
        };
      });

    const totalBudget = sumDzd(state.events.map((e) => e.budget_dzd || "0"));
    const totalSpent = sumDzd(state.expenses.map((x) => x.amount_dzd));
    const totalCheckins = clubRows.reduce((s, r) => s + r.checkins, 0);
    const avgCost = totalCheckins > 0 ? (toBigInt(totalSpent) / BigInt(totalCheckins)).toString() : "0";

    const eventsFinance = state.events.map((ev) => {
      const club = state.clubs.find((c) => c.id === ev.club_id);
      const cats = state.categories.filter((c) => c.event_id === ev.id);
      const reservations = cats.reduce((s, c) => s + c.reserved_count, 0);
      const quota = cats.reduce((s, c) => s + c.quota, 0);
      const spent = getEventSpentDzd(state, ev.id);
      const budget = ev.budget_dzd || "0";
      return {
        event_id: ev.id,
        title: ev.title,
        event_type: ev.event_type,
        club_id: ev.club_id,
        club_name: club.name,
        starts_at: ev.starts_at,
        venue: ev.venue,
        reservations,
        checkins: Math.round(reservations * 0.72),
        remaining_quota: Math.max(quota - reservations, 0),
        budget_dzd: budget,
        spent_dzd: spent,
        over_budget: toBigInt(spent) > toBigInt(budget),
      };
    });

    return {
      scope: "all",
      totals: {
        events: state.events.length,
        participants: clubRows.reduce((s, r) => s + r.participants, 0),
        reservations: clubRows.reduce((s, r) => s + r.reservations, 0),
        checkins: totalCheckins,
        total_budget_dzd: totalBudget,
        total_spent_dzd: totalSpent,
        avg_cost_per_attendee_dzd: avgCost,
      },
      clubs: clubRows,
      spend_by_category: buildSpendByCategory(state.expenses),
      monthly_spend: buildMonthlySpend(state.events, state.expenses),
      events_finance: eventsFinance,
      heatmap: buildHeatmap(state, state.events),
    };
  },

  async getClubInsights(token) {
    await wait(130);
    const state = readState();
    const user = getCurrentUser(state, token);
    if (user.role !== "ORGANIZER" || !user.club_id) {
      throw makeMockError("Organizer role required.", 403);
    }
    const club = state.clubs.find((c) => c.id === user.club_id);
    const clubEvents = state.events
      .filter((e) => e.club_id === club.id)
      .sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime());
    const evIds = new Set(clubEvents.map((e) => e.id));
    const clubExpenses = state.expenses.filter((x) => evIds.has(x.event_id));

    const eventRows = clubEvents.map((ev) => {
      const cats = state.categories.filter((c) => c.event_id === ev.id);
      const quota = cats.reduce((s, c) => s + c.quota, 0);
      const reservations = cats.reduce((s, c) => s + c.reserved_count, 0);
      const usedTickets = state.tickets.filter((t) => t.event_id === ev.id && t.status === "USED").length;
      const checkins = Math.max(usedTickets, Math.round(reservations * 0.72));
      const budget = ev.budget_dzd || "0";
      const spent = getEventSpentDzd(state, ev.id);
      return {
        event_id: ev.id,
        title: ev.title,
        event_type: ev.event_type,
        starts_at: ev.starts_at,
        venue: ev.venue,
        reservations,
        checkins,
        remaining_quota: Math.max(quota - reservations, 0),
        budget_dzd: budget,
        spent_dzd: spent,
        over_budget: toBigInt(spent) > toBigInt(budget),
      };
    });

    const totalBudget = sumDzd(clubEvents.map((e) => e.budget_dzd || "0"));
    const totalSpent = sumDzd(clubExpenses.map((x) => x.amount_dzd));
    const totalCheckins = eventRows.reduce((s, r) => s + r.checkins, 0);
    const avgCost = totalCheckins > 0 ? (toBigInt(totalSpent) / BigInt(totalCheckins)).toString() : "0";

    return {
      scope: "club",
      club_id: club.id,
      club_name: club.name,
      totals: {
        events: clubEvents.length,
        participants: eventRows.reduce((s, r) => s + r.reservations, 0),
        reservations: eventRows.reduce((s, r) => s + r.reservations, 0),
        checkins: totalCheckins,
        total_budget_dzd: totalBudget,
        total_spent_dzd: totalSpent,
        avg_cost_per_attendee_dzd: avgCost,
      },
      events: eventRows,
      spend_by_category: buildSpendByCategory(clubExpenses),
      monthly_spend: buildMonthlySpend(clubEvents, clubExpenses),
      heatmap: buildHeatmap(state, clubEvents),
    };
  },

  async getEventInsights(token, eventId) {
    await wait(120);
    const state = readState();
    const user = getCurrentUser(state, token);
    const ev = state.events.find((e) => e.id === Number(eventId));
    if (!ev) throw makeMockError("Event not found.", 404);
    if (user.role !== "ADMIN" && (user.role !== "ORGANIZER" || user.club_id !== ev.club_id)) {
      throw makeMockError("You do not have permission to view this event's insights.", 403);
    }
    const cats = state.categories.filter((c) => c.event_id === ev.id).map(serializeCategory);
    const expenses = state.expenses.filter((x) => x.event_id === ev.id);
    const spent = sumDzd(expenses.map((x) => x.amount_dzd));
    const budget = ev.budget_dzd || "0";
    const reservations = cats.reduce((s, c) => s + c.reserved_count, 0);
    const checkins = Math.max(
      state.tickets.filter((t) => t.event_id === ev.id && t.status === "USED").length,
      Math.round(reservations * 0.72),
    );
    const avgCost = checkins > 0 ? (toBigInt(spent) / BigInt(checkins)).toString() : "0";

    return {
      event_id: ev.id,
      title: ev.title,
      budget_dzd: budget,
      spent_dzd: spent,
      over_budget: toBigInt(spent) > toBigInt(budget),
      totals: {
        events: 1,
        participants: reservations,
        reservations,
        checkins,
        total_budget_dzd: budget,
        total_spent_dzd: spent,
        avg_cost_per_attendee_dzd: avgCost,
      },
      categories: cats.map((c) => ({
        category_id: c.id,
        name: c.name,
        quota: c.quota,
        reserved_count: c.reserved_count,
        remaining: c.remaining,
      })),
      expenses,
      spend_by_category: buildSpendByCategory(expenses),
    };
  },

  // Helper used by Scanner demo quick-pick chips (mock mode only)
  getDemoScanTokens(clubId) {
    const state = readState();
    return state.tickets
      .map((t) => {
        const ev = state.events.find((e) => e.id === t.event_id);
        const participant = state.users.find((u) => u.id === t.participant_id);
        const club = state.clubs.find((c) => c.id === ev.club_id);
        return {
          ticket_id: t.id,
          event_title: ev.title,
          club_id: club.id,
          club_name: club.name,
          participant_name: participant.full_name,
          status: t.status,
          same_club: club.id === clubId,
          token: createServerQrToken(t),
        };
      })
      .slice(0, 10);
  },
};
