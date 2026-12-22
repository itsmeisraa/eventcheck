import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import fs from "node:fs";
import express, { type NextFunction, type Request, type Response } from "express";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.APP_PORT || 3000);
const HOST = "0.0.0.0";
const IS_PROD = process.env.NODE_ENV === "production";

const JWT_SECRET =
  process.env.JWT_SECRET_KEY || crypto.randomBytes(32).toString("hex");
const QR_HMAC_SECRET =
  process.env.QR_HMAC_SECRET || crypto.randomBytes(32).toString("hex");
const ACCESS_TOKEN_EXPIRE_MINUTES = Number(
  process.env.ACCESS_TOKEN_EXPIRE_MINUTES || 60,
);
const WEATHER_TIMEOUT_SECONDS = Number(
  process.env.WEATHER_TIMEOUT_SECONDS || 4,
);
const WEATHER_CACHE_TTL_SECONDS = Number(
  process.env.WEATHER_CACHE_TTL_SECONDS || 600,
);

const DEMO_PASSWORD = process.env.DEMO_SEED_PASSWORD || "EventTracker2026!";

type UserRole = "PARTICIPANT" | "ORGANIZER" | "ADMIN";
type EventType = "HACKATHON" | "CTF" | "DATATHON" | "TRIP" | "HIKE" | "OTHER";
type TicketStatus = "VALID" | "USED";

const VALID_EVENT_TYPES = new Set<EventType>([
  "HACKATHON",
  "CTF",
  "DATATHON",
  "TRIP",
  "HIKE",
  "OTHER",
]);

interface ClubRecord {
  id: number;
  name: string;
  slug: string;
  description: string;
  color: string;
}

interface UserRecord {
  id: number;
  full_name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  club_id: number | null;
  created_at: string;
}

interface TicketCategoryRecord {
  id: number;
  event_id: number;
  name: string;
  quota: number;
  reserved_count: number;
  created_at: string;
}

interface EventRecord {
  id: number;
  club_id: number;
  title: string;
  description: string;
  event_type: EventType;
  venue: string;
  starts_at: string;
  ends_at: string | null;
  is_outdoor: boolean;
  latitude: number | null;
  longitude: number | null;
  created_by: number | null;
  created_at: string;
}

interface TicketRecord {
  id: number;
  event_id: number;
  category_id: number;
  participant_id: number;
  token_id: string;
  status: TicketStatus;
  issued_at: string;
  used_at: string | null;
  scanned_by: number | null;
}

interface WeatherForecast {
  date: string;
  temperature_max_c: number;
  temperature_min_c: number;
  precipitation_probability_pct: number | null;
  wind_speed_max_kmh: number | null;
  weather_code: number | null;
  condition: string;
}

interface AuthedRequest extends Request {
  user?: UserRecord;
}

// ---------------------------------------------------------------------------
// Crypto helpers (password hashing, JWT HS256, HMAC-SHA256 QR tokens)
// ---------------------------------------------------------------------------

function base64UrlEncode(input: Buffer | string): string {
  const buf = typeof input === "string" ? Buffer.from(input, "utf-8") : input;
  return buf.toString("base64url");
}

function base64UrlDecode(input: string): Buffer {
  return Buffer.from(input, "base64url");
}

function timingSafeEqualStr(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf-8");
  const bufB = Buffer.from(b, "utf-8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function hashPassword(plain: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(plain, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function verifyPassword(plain: string, stored: string): boolean {
  const parts = stored.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(plain, salt, 64);
  const storedBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function createAccessToken(user: UserRecord): { token: string; expires_in: number } {
  const expiresIn = Math.max(60, Math.floor(ACCESS_TOKEN_EXPIRE_MINUTES * 60));
  const nowSec = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = base64UrlEncode(
    JSON.stringify({
      sub: String(user.id),
      role: user.role,
      club_id: user.club_id,
      type: "access",
      iat: nowSec,
      exp: nowSec + expiresIn,
    }),
  );
  const sig = crypto
    .createHmac("sha256", JWT_SECRET)
    .update(`${header}.${payload}`)
    .digest("base64url");
  return { token: `${header}.${payload}.${sig}`, expires_in: expiresIn };
}

function decodeAccessToken(token: string): { sub: string; role: UserRole; club_id: number | null } {
  const parts = token.split(".");
  if (parts.length !== 3) throw new Error("Invalid token format");
  const [header, payloadB64, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", JWT_SECRET)
    .update(`${header}.${payloadB64}`)
    .digest("base64url");
  if (!timingSafeEqualStr(expectedSig, sig)) throw new Error("Invalid signature");
  const payload = JSON.parse(base64UrlDecode(payloadB64).toString("utf-8")) as Record<string, unknown>;
  if (payload.type !== "access") throw new Error("Invalid token type");
  if (typeof payload.sub !== "string" || typeof payload.exp !== "number" || typeof payload.role !== "string") {
    throw new Error("Missing token claims");
  }
  if (payload.exp <= Math.floor(Date.now() / 1000)) throw new Error("Token expired");
  return {
    sub: payload.sub,
    role: payload.role as UserRole,
    club_id: typeof payload.club_id === "number" ? payload.club_id : null,
  };
}

function canonicalJson(obj: Record<string, unknown>): string {
  const sorted: Record<string, unknown> = {};
  for (const key of Object.keys(obj).sort()) {
    sorted[key] = obj[key];
  }
  return JSON.stringify(sorted);
}

function createQrToken(ticket: TicketRecord): string {
  const payload = {
    event_id: ticket.event_id,
    issued_at: new Date(ticket.issued_at).toISOString(),
    jti: ticket.token_id,
    ticket_id: ticket.id,
    version: 1,
  };
  const payloadB64 = base64UrlEncode(canonicalJson(payload));
  const sig = crypto
    .createHmac("sha256", QR_HMAC_SECRET)
    .update(payloadB64)
    .digest("base64url");
  return `${payloadB64}.${sig}`;
}

class QrTokenError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

function verifyQrToken(token: string): {
  ticket_id: number;
  event_id: number;
  jti: string;
  issued_at: string;
  version: number;
} {
  if (typeof token !== "string" || !token.trim()) {
    throw new QrTokenError("MALFORMED_TOKEN", "QR token is missing or empty");
  }
  const parts = token.trim().split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    throw new QrTokenError("MALFORMED_TOKEN", "QR token must have format 'payload.signature'");
  }
  const [payloadB64, providedSig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", QR_HMAC_SECRET)
    .update(payloadB64)
    .digest("base64url");
  if (!timingSafeEqualStr(expectedSig, providedSig)) {
    throw new QrTokenError("INVALID_SIGNATURE", "QR token signature is invalid");
  }
  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(base64UrlDecode(payloadB64).toString("utf-8")) as Record<string, unknown>;
  } catch {
    throw new QrTokenError("MALFORMED_TOKEN", "QR token payload could not be decoded");
  }
  if (
    !payload ||
    typeof payload !== "object" ||
    !("ticket_id" in payload) ||
    !("event_id" in payload) ||
    !("jti" in payload) ||
    !("issued_at" in payload) ||
    !("version" in payload)
  ) {
    throw new QrTokenError("MALFORMED_TOKEN", "QR token payload is missing required fields");
  }
  if (payload.version !== 1) {
    throw new QrTokenError("UNSUPPORTED_VERSION", "QR token version is not supported");
  }
  if (
    typeof payload.ticket_id !== "number" ||
    !Number.isInteger(payload.ticket_id) ||
    typeof payload.event_id !== "number" ||
    !Number.isInteger(payload.event_id) ||
    typeof payload.jti !== "string" ||
    !payload.jti ||
    typeof payload.issued_at !== "string"
  ) {
    throw new QrTokenError("MALFORMED_TOKEN", "QR token payload contains invalid field types");
  }
  return {
    ticket_id: payload.ticket_id,
    event_id: payload.event_id,
    jti: payload.jti,
    issued_at: payload.issued_at,
    version: payload.version,
  };
}

// ---------------------------------------------------------------------------
// In-memory store (seeded to mirror backend/seed.py)
// Note: ephemeral storage — data resets when the container restarts.
// ---------------------------------------------------------------------------

const clubs: ClubRecord[] = [];
const users: UserRecord[] = [];
const events: EventRecord[] = [];
const categories: TicketCategoryRecord[] = [];
const tickets: TicketRecord[] = [];

let nextClubId = 1;
let nextUserId = 1;
let nextEventId = 1;
let nextCategoryId = 1;
let nextTicketId = 1;

function seedDatabase() {
  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;
  const hourMs = 60 * 60 * 1000;
  const pwHash = hashPassword(DEMO_PASSWORD);
  const nowIso = new Date(now).toISOString();

  const clubSpecs: Array<[string, string, string, string]> = [
    ["ByteCraft", "bytecraft", "Software engineering, web, and hackathons at ESTIN", "#6366F1"],
    ["Nexus", "nexus", "Cybersecurity, CTFs, and network defense club", "#10B981"],
    ["SOAI", "soai", "School of AI Béjaïa — ML, data science, and datathons", "#F59E0B"],
    ["LDC", "ldc", "Leadership & Development Club — campus trips and soft skills", "#EC4899"],
    ["ORIGO", "origo", "Outdoor adventures, mountain hikes, and cultural exploration", "#0EA5E9"],
  ];

  const clubByName = new Map<string, ClubRecord>();
  for (const [name, slug, description, color] of clubSpecs) {
    const club: ClubRecord = { id: nextClubId++, name, slug, description, color };
    clubs.push(club);
    clubByName.set(name, club);
  }

  users.push({
    id: nextUserId++,
    full_name: "ESTIN Administration",
    email: "admin@estin.dz",
    password_hash: pwHash,
    role: "ADMIN",
    club_id: null,
    created_at: nowIso,
  });

  const organizerByClub = new Map<string, UserRecord>();
  const orgSpecs: Array<[string, string, string]> = [
    ["ByteCraft", "Yanis Boudiaf", "bytecraft.officer@estin.dz"],
    ["Nexus", "Meriem Khelifi", "nexus.officer@estin.dz"],
    ["SOAI", "Riadh Mansouri", "soai.officer@estin.dz"],
    ["LDC", "Lina Benali", "ldc.officer@estin.dz"],
    ["ORIGO", "Sami Ait-Ali", "origo.officer@estin.dz"],
  ];
  for (const [clubName, fullName, email] of orgSpecs) {
    const org: UserRecord = {
      id: nextUserId++,
      full_name: fullName,
      email,
      password_hash: pwHash,
      role: "ORGANIZER",
      club_id: clubByName.get(clubName)!.id,
      created_at: nowIso,
    };
    users.push(org);
    organizerByClub.set(clubName, org);
  }

  const students: UserRecord[] = [];
  const studentSpecs: Array<[string, string]> = [
    ["Amine Ziani", "student@estin.dz"],
    ["Sarah Toumi", "sarah.toumi@estin.dz"],
    ["Walid Haddad", "walid.haddad@estin.dz"],
    ["Ines Meziane", "ines.meziane@estin.dz"],
    ["Karim Brahimi", "karim.brahimi@estin.dz"],
    ["Nour Belkacem", "nour.belkacem@estin.dz"],
  ];
  for (const [fullName, email] of studentSpecs) {
    const stu: UserRecord = {
      id: nextUserId++,
      full_name: fullName,
      email,
      password_hash: pwHash,
      role: "PARTICIPANT",
      club_id: null,
      created_at: nowIso,
    };
    users.push(stu);
    students.push(stu);
  }

  const eventSpecs: Array<{
    club: string;
    title: string;
    description: string;
    event_type: EventType;
    venue: string;
    offsetDays: number;
    is_outdoor: boolean;
    lat: number | null;
    lon: number | null;
    categories: Array<[string, number]>;
  }> = [
    {
      club: "ByteCraft",
      title: "ByteCraft Winter Hackathon 2026",
      description: "48-hour free student hackathon building campus solutions at ESTIN Amizour.",
      event_type: "HACKATHON",
      venue: "ESTIN Main Amphitheater",
      offsetDays: 4,
      is_outdoor: false,
      lat: null,
      lon: null,
      categories: [
        ["Participant", 80],
        ["Member", 20],
        ["Staff", 10],
      ],
    },
    {
      club: "Nexus",
      title: "Nexus CyberCTF Finals",
      description: "Jeopardy & Attack-Defense CTF hosted on the ESTIN security lab cluster.",
      event_type: "CTF",
      venue: "ESTIN Cybersecurity Lab B2",
      offsetDays: 6,
      is_outdoor: false,
      lat: null,
      lon: null,
      categories: [
        ["Participant", 60],
        ["Member", 15],
      ],
    },
    {
      club: "SOAI",
      title: "SOAI Béjaïa AI Datathon",
      description: "Applied machine learning challenge on Algerian healthcare & energy datasets.",
      event_type: "DATATHON",
      venue: "ESTIN Innovation Hub",
      offsetDays: 11,
      is_outdoor: false,
      lat: null,
      lon: null,
      categories: [
        ["Participant", 70],
        ["Mentor", 10],
      ],
    },
    {
      club: "LDC",
      title: "LDC Cap Carbon Cultural Trip",
      description: "Free guided student trip to Cap Carbon & Pic des Singes in Béjaïa.",
      event_type: "TRIP",
      venue: "Cap Carbon, Béjaïa",
      offsetDays: 3,
      is_outdoor: true,
      lat: 36.7745,
      lon: 5.1036,
      categories: [
        ["Participant", 45],
        ["Staff", 5],
      ],
    },
    {
      club: "ORIGO",
      title: "ORIGO Tikjda Mountain Hike",
      description: "Full-day outdoor hike in Djurdjura National Park (weather-monitored).",
      event_type: "HIKE",
      venue: "Tikjda Trailhead, Djurdjura",
      offsetDays: 5,
      is_outdoor: true,
      lat: 36.4478,
      lon: 4.1292,
      categories: [
        ["Participant", 35],
        ["Guide", 5],
      ],
    },
  ];

  eventSpecs.forEach((spec, evIdx) => {
    const club = clubByName.get(spec.club)!;
    const org = organizerByClub.get(spec.club)!;
    const startsMs = now + spec.offsetDays * dayMs;
    const ev: EventRecord = {
      id: nextEventId++,
      club_id: club.id,
      title: spec.title,
      description: spec.description,
      event_type: spec.event_type,
      venue: spec.venue,
      starts_at: new Date(startsMs).toISOString(),
      ends_at: new Date(startsMs + 6 * hourMs).toISOString(),
      is_outdoor: spec.is_outdoor,
      latitude: spec.lat,
      longitude: spec.lon,
      created_by: org.id,
      created_at: nowIso,
    };
    events.push(ev);

    const createdCats: TicketCategoryRecord[] = [];
    for (const [catName, quota] of spec.categories) {
      const cat: TicketCategoryRecord = {
        id: nextCategoryId++,
        event_id: ev.id,
        name: catName,
        quota,
        reserved_count: 0,
        created_at: nowIso,
      };
      categories.push(cat);
      createdCats.push(cat);
    }

    const participantCat = createdCats[0];
    students.forEach((stu, stuIdx) => {
      if (evIdx === 4 && stuIdx >= 4) return;
      const isUsed = (stuIdx + evIdx) % 2 === 0;
      tickets.push({
        id: nextTicketId++,
        event_id: ev.id,
        category_id: participantCat.id,
        participant_id: stu.id,
        token_id: crypto.randomBytes(18).toString("base64url"),
        status: isUsed ? "USED" : "VALID",
        issued_at: nowIso,
        used_at: isUsed ? new Date(now - 2 * hourMs).toISOString() : null,
        scanned_by: isUsed ? org.id : null,
      });
      participantCat.reserved_count += 1;
    });
  });

  console.log(
    `[EventTracker] Seeded ${clubs.length} clubs, ${users.length} users, ${events.length} events, ${tickets.length} tickets (in-memory).`,
  );
}

seedDatabase();

// ---------------------------------------------------------------------------
// Serializers
// ---------------------------------------------------------------------------

function clubBrief(clubId: number | null) {
  if (clubId === null) return null;
  const c = clubs.find((item) => item.id === clubId);
  if (!c) return null;
  return { id: c.id, name: c.name, slug: c.slug, color: c.color };
}

function serializeUser(user: UserRecord) {
  return {
    id: user.id,
    full_name: user.full_name,
    email: user.email,
    role: user.role,
    club_id: user.club_id,
    club: clubBrief(user.club_id),
    created_at: user.created_at,
  };
}

function serializeCategory(cat: TicketCategoryRecord) {
  return {
    ...cat,
    remaining: Math.max(cat.quota - cat.reserved_count, 0),
  };
}

function serializeEvent(ev: EventRecord) {
  const club = clubs.find((c) => c.id === ev.club_id)!;
  const evCats = categories
    .filter((c) => c.event_id === ev.id)
    .sort((a, b) => a.id - b.id)
    .map(serializeCategory);
  const totalQuota = evCats.reduce((sum, c) => sum + c.quota, 0);
  const totalReserved = evCats.reduce((sum, c) => sum + c.reserved_count, 0);
  return {
    ...ev,
    club,
    categories: evCats,
    total_quota: totalQuota,
    total_reserved: totalReserved,
    total_remaining: Math.max(totalQuota - totalReserved, 0),
  };
}

function serializeTicket(ticket: TicketRecord) {
  const ev = events.find((e) => e.id === ticket.event_id)!;
  const club = clubs.find((c) => c.id === ev.club_id)!;
  const cat = categories.find((c) => c.id === ticket.category_id)!;
  return {
    id: ticket.id,
    event_id: ticket.event_id,
    category_id: ticket.category_id,
    participant_id: ticket.participant_id,
    token_id: ticket.token_id,
    qr_token: createQrToken(ticket),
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

function buildTotals(evCount: number, participants: number, reservations: number, checkins: number) {
  return { events: evCount, participants, reservations, checkins };
}

// ---------------------------------------------------------------------------
// Auth / Role middleware
// ---------------------------------------------------------------------------

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) {
    res.status(401).json({ detail: "Not authenticated" });
    return;
  }
  const token = header.slice(7).trim();
  try {
    const payload = decodeAccessToken(token);
    const userId = Number(payload.sub);
    const user = users.find((u) => u.id === userId);
    if (!user) {
      res.status(401).json({ detail: "User not found" });
      return;
    }
    req.user = user;
    next();
  } catch {
    res.status(401).json({ detail: "Could not validate credentials" });
  }
}

function requireRoles(...roles: UserRole[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    requireAuth(req, res, () => {
      if (!req.user || !roles.includes(req.user.role)) {
        res.status(403).json({ detail: "Insufficient permissions for this action" });
        return;
      }
      next();
    });
  };
}

// ---------------------------------------------------------------------------
// Weather service (Open-Meteo + TTL cache + graceful fallback)
// ---------------------------------------------------------------------------

const WMO_CONDITIONS: Record<number, string> = {
  0: "Clear sky",
  1: "Mainly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Fog",
  48: "Depositing rime fog",
  51: "Light drizzle",
  53: "Moderate drizzle",
  55: "Dense drizzle",
  61: "Slight rain",
  63: "Moderate rain",
  65: "Heavy rain",
  71: "Slight snow",
  73: "Moderate snow",
  75: "Heavy snow",
  80: "Slight rain showers",
  81: "Moderate rain showers",
  82: "Violent rain showers",
  95: "Thunderstorm",
  96: "Thunderstorm with slight hail",
  99: "Thunderstorm with heavy hail",
};

const weatherCache = new Map<string, { expiresAt: number; forecast: WeatherForecast }>();

async function fetchEventWeather(ev: EventRecord) {
  if (!ev.is_outdoor) {
    return {
      eligible: false,
      available: false,
      cached: false,
      message: "Not eligible: weather forecast is only available for outdoor events",
      forecast: null,
    };
  }
  if (ev.latitude === null || ev.longitude === null) {
    return {
      eligible: false,
      available: false,
      cached: false,
      message: "Not eligible: event has no geographic coordinates",
      forecast: null,
    };
  }
  const now = Date.now();
  const startsMs = new Date(ev.starts_at).getTime();
  if (startsMs < now) {
    return {
      eligible: false,
      available: false,
      cached: false,
      message: "Not eligible: event has already started",
      forecast: null,
    };
  }
  if (startsMs > now + 7 * 24 * 60 * 60 * 1000) {
    return {
      eligible: false,
      available: false,
      cached: false,
      message: "Not eligible: weather forecast is only available within 7 days",
      forecast: null,
    };
  }

  const targetDate = new Date(startsMs).toISOString().slice(0, 10);
  const key = `${ev.latitude.toFixed(4)}:${ev.longitude.toFixed(4)}:${targetDate}`;
  const cached = weatherCache.get(key);
  if (cached && cached.expiresAt > now) {
    return {
      eligible: true,
      available: true,
      cached: true,
      message: "Weather forecast loaded from cache",
      forecast: cached.forecast,
    };
  }

  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.searchParams.set("latitude", String(ev.latitude));
  url.searchParams.set("longitude", String(ev.longitude));
  url.searchParams.set(
    "daily",
    "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max",
  );
  url.searchParams.set("timezone", "UTC");
  url.searchParams.set("start_date", targetDate);
  url.searchParams.set("end_date", targetDate);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), WEATHER_TIMEOUT_SECONDS * 1000);

  try {
    const resp = await fetch(url.toString(), { signal: controller.signal });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const data = (await resp.json()) as {
      daily?: {
        time?: string[];
        weather_code?: Array<number | null>;
        temperature_2m_max?: number[];
        temperature_2m_min?: number[];
        precipitation_probability_max?: Array<number | null>;
        wind_speed_10m_max?: Array<number | null>;
      };
    };
    const daily = data.daily;
    if (!daily?.time?.[0] || daily.temperature_2m_max?.[0] === undefined || daily.temperature_2m_min?.[0] === undefined) {
      throw new Error("Missing daily data");
    }
    const weatherCode = daily.weather_code?.[0] ?? null;
    const forecast: WeatherForecast = {
      date: String(daily.time[0]),
      temperature_max_c: Number(daily.temperature_2m_max[0]),
      temperature_min_c: Number(daily.temperature_2m_min[0]),
      precipitation_probability_pct:
        daily.precipitation_probability_max?.[0] !== null && daily.precipitation_probability_max?.[0] !== undefined
          ? Math.round(Number(daily.precipitation_probability_max[0]))
          : null,
      wind_speed_max_kmh:
        daily.wind_speed_10m_max?.[0] !== null && daily.wind_speed_10m_max?.[0] !== undefined
          ? Number(daily.wind_speed_10m_max[0])
          : null,
      weather_code: weatherCode !== null ? Number(weatherCode) : null,
      condition:
        weatherCode !== null ? WMO_CONDITIONS[Number(weatherCode)] || "Variable conditions" : "Unknown",
    };
    if (WEATHER_CACHE_TTL_SECONDS > 0) {
      weatherCache.set(key, {
        expiresAt: now + WEATHER_CACHE_TTL_SECONDS * 1000,
        forecast,
      });
    }
    return {
      eligible: true,
      available: true,
      cached: false,
      message: "Weather forecast available",
      forecast,
    };
  } catch {
    return {
      eligible: true,
      available: false,
      cached: false,
      message: "Weather forecast unavailable",
      forecast: null,
    };
  } finally {
    clearTimeout(timer);
  }
}

// ---------------------------------------------------------------------------
// Express App & API Router
// ---------------------------------------------------------------------------

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

const api = express.Router();

// Health check
api.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "eventtracker-api", database: "in-memory" });
});
app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "eventtracker-api", database: "in-memory" });
});

// Auth routes
api.post("/auth/register", (req, res) => {
  const fullName = typeof req.body?.full_name === "string" ? req.body.full_name.trim() : "";
  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const password = typeof req.body?.password === "string" ? req.body.password : "";

  if (fullName.length < 2 || fullName.length > 120) {
    res.status(422).json({ detail: "full_name must be between 2 and 120 characters" });
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(422).json({ detail: "Please enter a valid email address" });
    return;
  }
  if (password.length < 8 || password.length > 128) {
    res.status(422).json({ detail: "password must be at least 8 characters" });
    return;
  }
  if (users.some((u) => u.email === email)) {
    res.status(409).json({ detail: "An account with this email already exists" });
    return;
  }
  const user: UserRecord = {
    id: nextUserId++,
    full_name: fullName,
    email,
    password_hash: hashPassword(password),
    role: "PARTICIPANT",
    club_id: null,
    created_at: new Date().toISOString(),
  };
  users.push(user);
  const { token, expires_in } = createAccessToken(user);
  res.status(201).json({
    access_token: token,
    token_type: "bearer",
    expires_in,
    user: serializeUser(user),
  });
});

function handleLogin(emailRaw: unknown, passwordRaw: unknown, res: Response) {
  const email = typeof emailRaw === "string" ? emailRaw.trim().toLowerCase() : "";
  const password = typeof passwordRaw === "string" ? passwordRaw : "";
  const user = users.find((u) => u.email === email);
  if (!user || !verifyPassword(password, user.password_hash)) {
    res.status(401).json({ detail: "Invalid email or password" });
    return;
  }
  const { token, expires_in } = createAccessToken(user);
  res.json({
    access_token: token,
    token_type: "bearer",
    expires_in,
    user: serializeUser(user),
  });
}

api.post("/auth/login", (req, res) => {
  handleLogin(req.body?.email, req.body?.password, res);
});

api.post("/auth/token", (req, res) => {
  handleLogin(req.body?.username, req.body?.password, res);
});

api.get("/auth/me", requireAuth, (req: AuthedRequest, res) => {
  res.json(serializeUser(req.user!));
});

// Clubs
api.get("/clubs", (_req, res) => {
  const sorted = [...clubs].sort((a, b) => a.name.localeCompare(b.name));
  res.json(sorted);
});

// Events
api.get("/events", (req, res) => {
  let result = [...events];
  const clubIdParam = req.query.club_id;
  if (typeof clubIdParam === "string" && clubIdParam.trim()) {
    const clubId = Number(clubIdParam);
    if (!Number.isInteger(clubId) || clubId <= 0) {
      res.status(422).json({ detail: "club_id must be a positive integer" });
      return;
    }
    result = result.filter((e) => e.club_id === clubId);
  }
  const eventTypeParam = req.query.event_type;
  if (typeof eventTypeParam === "string" && eventTypeParam.trim()) {
    if (!VALID_EVENT_TYPES.has(eventTypeParam as EventType)) {
      res.status(422).json({ detail: "Invalid event_type" });
      return;
    }
    result = result.filter((e) => e.event_type === eventTypeParam);
  }
  if (req.query.upcoming_only === "true") {
    const now = Date.now();
    result = result.filter((e) => new Date(e.starts_at).getTime() >= now);
  }
  const q = typeof req.query.q === "string" ? req.query.q.trim().toLowerCase() : "";
  if (q) {
    result = result.filter(
      (e) =>
        e.title.toLowerCase().includes(q) || e.venue.toLowerCase().includes(q),
    );
  }
  result.sort(
    (a, b) =>
      new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime() ||
      a.id - b.id,
  );
  res.json(result.map(serializeEvent));
});

api.get("/events/:eventId", (req, res) => {
  const eventId = Number(req.params.eventId);
  const ev = events.find((e) => e.id === eventId);
  if (!ev) {
    res.status(404).json({ detail: "Event not found" });
    return;
  }
  res.json(serializeEvent(ev));
});

api.get("/events/:eventId/weather", async (req, res) => {
  const eventId = Number(req.params.eventId);
  const ev = events.find((e) => e.id === eventId);
  if (!ev) {
    res.status(404).json({ detail: "Event not found" });
    return;
  }
  const weather = await fetchEventWeather(ev);
  res.json(weather);
});

api.post("/events", requireRoles("ORGANIZER"), (req: AuthedRequest, res) => {
  const user = req.user!;
  const body = req.body || {};
  const targetClubId = typeof body.club_id === "number" ? body.club_id : user.club_id;
  if (targetClubId === null) {
    res.status(403).json({ detail: "You must belong to a club to create an event" });
    return;
  }
  if (user.club_id !== targetClubId) {
    res.status(403).json({ detail: "You can only manage events for your own club" });
    return;
  }
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const description = typeof body.description === "string" ? body.description.trim() : "";
  const venue = typeof body.venue === "string" ? body.venue.trim() : "";
  const eventType: EventType = VALID_EVENT_TYPES.has(body.event_type) ? body.event_type : "OTHER";
  const startsDate = body.starts_at ? new Date(String(body.starts_at)) : new Date(NaN);
  const endsDate = body.ends_at ? new Date(String(body.ends_at)) : null;

  if (title.length < 3 || title.length > 160) {
    res.status(422).json({ detail: "title must be between 3 and 160 characters" });
    return;
  }
  if (venue.length < 2 || venue.length > 200) {
    res.status(422).json({ detail: "venue must be between 2 and 200 characters" });
    return;
  }
  if (Number.isNaN(startsDate.getTime()) || startsDate.getTime() <= Date.now()) {
    res.status(422).json({ detail: "starts_at must be in the future" });
    return;
  }
  if (endsDate && (Number.isNaN(endsDate.getTime()) || endsDate.getTime() < startsDate.getTime())) {
    res.status(422).json({ detail: "ends_at must be greater than or equal to starts_at" });
    return;
  }

  const lat = body.latitude === null || body.latitude === undefined || body.latitude === "" ? null : Number(body.latitude);
  const lon = body.longitude === null || body.longitude === undefined || body.longitude === "" ? null : Number(body.longitude);
  if ((lat === null) !== (lon === null)) {
    res.status(422).json({ detail: "latitude and longitude must both be provided or both omitted" });
    return;
  }
  if (lat !== null && (!Number.isFinite(lat) || lat < -90 || lat > 90)) {
    res.status(422).json({ detail: "latitude must be between -90 and 90" });
    return;
  }
  if (lon !== null && (!Number.isFinite(lon) || lon < -180 || lon > 180)) {
    res.status(422).json({ detail: "longitude must be between -180 and 180" });
    return;
  }

  const ev: EventRecord = {
    id: nextEventId++,
    club_id: targetClubId,
    title,
    description,
    event_type: eventType,
    venue,
    starts_at: startsDate.toISOString(),
    ends_at: endsDate ? endsDate.toISOString() : null,
    is_outdoor: Boolean(body.is_outdoor),
    latitude: lat,
    longitude: lon,
    created_by: user.id,
    created_at: new Date().toISOString(),
  };
  events.push(ev);
  res.status(201).json(serializeEvent(ev));
});

api.post("/events/:eventId/categories", requireRoles("ORGANIZER"), (req: AuthedRequest, res) => {
  const eventId = Number(req.params.eventId);
  const ev = events.find((e) => e.id === eventId);
  if (!ev) {
    res.status(404).json({ detail: "Event not found" });
    return;
  }
  if (req.user!.club_id !== ev.club_id) {
    res.status(403).json({ detail: "You can only manage events for your own club" });
    return;
  }
  const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
  const quota = Number(req.body?.quota);
  if (name.length < 2 || name.length > 64) {
    res.status(422).json({ detail: "name must be between 2 and 64 characters" });
    return;
  }
  if (!Number.isInteger(quota) || quota < 0 || quota > 100000) {
    res.status(422).json({ detail: "quota must be an integer between 0 and 100000" });
    return;
  }
  if (
    categories.some(
      (c) => c.event_id === ev.id && c.name.toLowerCase() === name.toLowerCase(),
    )
  ) {
    res.status(409).json({ detail: "A category with this name already exists for this event" });
    return;
  }
  const cat: TicketCategoryRecord = {
    id: nextCategoryId++,
    event_id: ev.id,
    name,
    quota,
    reserved_count: 0,
    created_at: new Date().toISOString(),
  };
  categories.push(cat);
  res.status(201).json(serializeCategory(cat));
});

api.patch(
  "/events/:eventId/categories/:categoryId",
  requireRoles("ORGANIZER"),
  (req: AuthedRequest, res) => {
    const eventId = Number(req.params.eventId);
    const categoryId = Number(req.params.categoryId);
    const ev = events.find((e) => e.id === eventId);
    if (!ev) {
      res.status(404).json({ detail: "Event not found" });
      return;
    }
    if (req.user!.club_id !== ev.club_id) {
      res.status(403).json({ detail: "You can only manage events for your own club" });
      return;
    }
    const cat = categories.find((c) => c.id === categoryId && c.event_id === eventId);
    if (!cat) {
      res.status(404).json({ detail: "Ticket category not found for this event" });
      return;
    }
    if (req.body?.quota !== undefined && req.body?.quota !== null) {
      const nextQuota = Number(req.body.quota);
      if (!Number.isInteger(nextQuota) || nextQuota < 0 || nextQuota > 100000) {
        res.status(422).json({ detail: "quota must be an integer between 0 and 100000" });
        return;
      }
      if (nextQuota < cat.reserved_count) {
        res.status(409).json({
          detail: `Cannot lower quota to ${nextQuota}: ${cat.reserved_count} seats are already reserved`,
        });
        return;
      }
      cat.quota = nextQuota;
    }
    if (req.body?.name !== undefined && req.body?.name !== null) {
      const nextName = String(req.body.name).trim();
      if (nextName.length < 2 || nextName.length > 64) {
        res.status(422).json({ detail: "name must be between 2 and 64 characters" });
        return;
      }
      if (
        categories.some(
          (c) =>
            c.event_id === ev.id &&
            c.id !== cat.id &&
            c.name.toLowerCase() === nextName.toLowerCase(),
        )
      ) {
        res.status(409).json({ detail: "Category update conflicts with existing data" });
        return;
      }
      cat.name = nextName;
    }
    res.json(serializeCategory(cat));
  },
);

// Reservations
api.post(
  "/events/:eventId/reservations",
  requireRoles("PARTICIPANT"),
  (req: AuthedRequest, res) => {
    const eventId = Number(req.params.eventId);
    const categoryId = Number(req.body?.category_id);
    const ev = events.find((e) => e.id === eventId);
    if (!ev) {
      res.status(404).json({ detail: "Event not found" });
      return;
    }
    const cat = categories.find((c) => c.id === categoryId);
    if (!cat) {
      res.status(404).json({ detail: "Ticket category not found" });
      return;
    }
    if (cat.event_id !== eventId) {
      res.status(404).json({ detail: "Ticket category does not belong to this event" });
      return;
    }
    const already = tickets.some(
      (t) => t.event_id === eventId && t.participant_id === req.user!.id,
    );
    if (already) {
      res.status(409).json({ detail: "You already have a ticket for this event" });
      return;
    }
    if (cat.reserved_count >= cat.quota) {
      res.status(409).json({ detail: "This ticket category is full" });
      return;
    }
    const ticket: TicketRecord = {
      id: nextTicketId++,
      event_id: eventId,
      category_id: cat.id,
      participant_id: req.user!.id,
      token_id: crypto.randomBytes(18).toString("base64url"),
      status: "VALID",
      issued_at: new Date().toISOString(),
      used_at: null,
      scanned_by: null,
    };
    tickets.push(ticket);
    cat.reserved_count += 1;
    res.status(201).json(serializeTicket(ticket));
  },
);

api.get(
  "/events/:eventId/reservations",
  requireRoles("ORGANIZER"),
  (req: AuthedRequest, res) => {
    const eventId = Number(req.params.eventId);
    const ev = events.find((e) => e.id === eventId);
    if (!ev) {
      res.status(404).json({ detail: "Event not found" });
      return;
    }
    if (req.user!.club_id !== ev.club_id) {
      res.status(403).json({ detail: "You can only manage events for your own club" });
      return;
    }
    const rows = tickets
      .filter((t) => t.event_id === eventId)
      .sort(
        (a, b) =>
          new Date(b.issued_at).getTime() - new Date(a.issued_at).getTime() ||
          b.id - a.id,
      )
      .map((t) => {
        const participant = users.find((u) => u.id === t.participant_id)!;
        const cat = categories.find((c) => c.id === t.category_id)!;
        return {
          ticket_id: t.id,
          event_id: t.event_id,
          category_id: t.category_id,
          category_name: cat.name,
          participant_id: t.participant_id,
          participant_name: participant.full_name,
          participant_email: participant.email,
          status: t.status,
          issued_at: t.issued_at,
          used_at: t.used_at,
        };
      });
    res.json(rows);
  },
);

// My Tickets & individual Ticket
api.get("/me/tickets", requireAuth, (req: AuthedRequest, res) => {
  const mine = tickets
    .filter((t) => t.participant_id === req.user!.id)
    .sort(
      (a, b) =>
        new Date(b.issued_at).getTime() - new Date(a.issued_at).getTime() ||
        b.id - a.id,
    )
    .map(serializeTicket);
  res.json(mine);
});

api.get("/tickets/:ticketId", requireAuth, (req: AuthedRequest, res) => {
  const ticketId = Number(req.params.ticketId);
  const ticket = tickets.find((t) => t.id === ticketId);
  if (!ticket) {
    res.status(404).json({ detail: { code: "TICKET_NOT_FOUND", message: "Ticket not found" } });
    return;
  }
  const ev = events.find((e) => e.id === ticket.event_id)!;
  const isOwner = req.user!.id === ticket.participant_id;
  const isClubOrg = req.user!.role === "ORGANIZER" && req.user!.club_id === ev.club_id;
  if (!isOwner && !isClubOrg) {
    res.status(403).json({
      detail: { code: "FORBIDDEN", message: "You do not have permission to view this ticket" },
    });
    return;
  }
  res.json(serializeTicket(ticket));
});

// QR Scan Validation
api.post("/scan/validate", requireRoles("ORGANIZER"), (req: AuthedRequest, res) => {
  const token = typeof req.body?.token === "string" ? req.body.token : "";
  const expectedEventId =
    typeof req.body?.event_id === "number" ? req.body.event_id : null;

  let payload: ReturnType<typeof verifyQrToken>;
  try {
    payload = verifyQrToken(token);
  } catch (err) {
    const code = err instanceof QrTokenError ? err.code : "MALFORMED_TOKEN";
    const message = err instanceof Error ? err.message : "Invalid QR token";
    res.status(422).json({ detail: { code, message } });
    return;
  }

  const ticket = tickets.find((t) => t.id === payload.ticket_id);
  if (!ticket) {
    res.status(404).json({ detail: { code: "TICKET_NOT_FOUND", message: "Ticket not found" } });
    return;
  }
  if (!timingSafeEqualStr(ticket.token_id, payload.jti) || ticket.event_id !== payload.event_id) {
    res.status(422).json({
      detail: {
        code: "INVALID_SIGNATURE",
        message: "QR token does not match the ticket record",
      },
    });
    return;
  }

  const ev = events.find((e) => e.id === ticket.event_id)!;
  if (req.user!.club_id !== ev.club_id) {
    res.status(403).json({
      detail: {
        code: "WRONG_CLUB",
        message: "You do not have permission to scan tickets for this club's event",
      },
    });
    return;
  }

  if (expectedEventId !== null && ticket.event_id !== expectedEventId) {
    res.status(409).json({
      detail: {
        code: "WRONG_EVENT",
        message: `Ticket belongs to '${ev.title}', not the selected event`,
        ticket_event_id: ticket.event_id,
      },
    });
    return;
  }

  if (ticket.status !== "VALID") {
    if (ticket.used_at) {
      const d = new Date(ticket.used_at);
      const hhmm = `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
      res.status(409).json({
        detail: {
          code: "ALREADY_USED",
          message: `Already scanned at ${hhmm}`,
          used_at: ticket.used_at,
        },
      });
      return;
    }
    res.status(409).json({
      detail: {
        code: "ALREADY_USED",
        message: "Ticket has already been scanned",
      },
    });
    return;
  }

  ticket.status = "USED";
  ticket.used_at = new Date().toISOString();
  ticket.scanned_by = req.user!.id;

  const participant = users.find((u) => u.id === ticket.participant_id)!;
  const cat = categories.find((c) => c.id === ticket.category_id)!;

  res.json({
    code: "ACCEPTED",
    message: "Check-in confirmed",
    ticket_id: ticket.id,
    event_id: ticket.event_id,
    event_title: ev.title,
    category_name: cat.name,
    participant_name: participant.full_name,
    participant_email: participant.email,
    status: "USED",
    used_at: ticket.used_at,
    scanned_by: req.user!.id,
  });
});

// Dashboards
api.get("/dashboard/admin", requireRoles("ADMIN"), (_req, res) => {
  const sortedClubs = [...clubs].sort(
    (a, b) => a.name.localeCompare(b.name) || a.id - b.id,
  );
  const rows = sortedClubs.map((club) => {
    const clubEvents = events.filter((e) => e.club_id === club.id);
    const clubEventIds = new Set(clubEvents.map((e) => e.id));
    const clubTickets = tickets.filter((t) => clubEventIds.has(t.event_id));
    const uniqueParticipants = new Set(clubTickets.map((t) => t.participant_id)).size;
    const checkins = clubTickets.filter((t) => t.status === "USED").length;
    return {
      club_id: club.id,
      club_name: club.name,
      club_color: club.color,
      events: clubEvents.length,
      participants: uniqueParticipants,
      reservations: clubTickets.length,
      checkins,
    };
  });
  const totalUniqueParticipants = new Set(tickets.map((t) => t.participant_id)).size;
  res.json({
    scope: "all",
    totals: buildTotals(
      rows.reduce((s, r) => s + r.events, 0),
      totalUniqueParticipants,
      rows.reduce((s, r) => s + r.reservations, 0),
      rows.reduce((s, r) => s + r.checkins, 0),
    ),
    clubs: rows,
  });
});

api.get("/dashboard/club", requireRoles("ORGANIZER"), (req: AuthedRequest, res) => {
  const clubId = req.user!.club_id;
  if (clubId === null) {
    res.status(403).json({ detail: "Organizer is not assigned to a club" });
    return;
  }
  const club = clubs.find((c) => c.id === clubId);
  if (!club) {
    res.status(404).json({ detail: "Club not found" });
    return;
  }
  const clubEvents = events
    .filter((e) => e.club_id === club.id)
    .sort(
      (a, b) =>
        new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime() ||
        a.id - b.id,
    );
  const clubEventIds = new Set(clubEvents.map((e) => e.id));
  const clubTickets = tickets.filter((t) => clubEventIds.has(t.event_id));
  const participants = new Set(clubTickets.map((t) => t.participant_id)).size;

  const rows = clubEvents.map((ev) => {
    const evTickets = clubTickets.filter((t) => t.event_id === ev.id);
    const evCats = categories.filter((c) => c.event_id === ev.id);
    const totalQuota = evCats.reduce((s, c) => s + c.quota, 0);
    const totalReserved = evCats.reduce((s, c) => s + c.reserved_count, 0);
    return {
      event_id: ev.id,
      title: ev.title,
      starts_at: ev.starts_at,
      venue: ev.venue,
      reservations: evTickets.length,
      checkins: evTickets.filter((t) => t.status === "USED").length,
      remaining_quota: Math.max(totalQuota - totalReserved, 0),
    };
  });

  res.json({
    scope: "club",
    club_id: club.id,
    club_name: club.name,
    totals: buildTotals(
      rows.length,
      participants,
      rows.reduce((s, r) => s + r.reservations, 0),
      rows.reduce((s, r) => s + r.checkins, 0),
    ),
    events: rows,
  });
});

api.get(
  "/dashboard/events/:eventId",
  requireRoles("ORGANIZER", "ADMIN"),
  (req: AuthedRequest, res) => {
    const eventId = Number(req.params.eventId);
    const ev = events.find((e) => e.id === eventId);
    if (!ev) {
      res.status(404).json({ detail: "Event not found" });
      return;
    }
    if (req.user!.role !== "ADMIN" && req.user!.club_id !== ev.club_id) {
      res.status(403).json({ detail: "You can only manage events for your own club" });
      return;
    }
    const evCats = categories
      .filter((c) => c.event_id === ev.id)
      .sort((a, b) => a.id - b.id);
    const evTickets = tickets.filter((t) => t.event_id === ev.id);
    const participants = new Set(evTickets.map((t) => t.participant_id)).size;

    const rows = evCats.map((cat) => ({
      category_id: cat.id,
      name: cat.name,
      quota: cat.quota,
      reserved_count: cat.reserved_count,
      remaining: Math.max(cat.quota - cat.reserved_count, 0),
    }));

    res.json({
      event_id: ev.id,
      title: ev.title,
      totals: buildTotals(
        1,
        participants,
        rows.reduce((s, r) => s + r.reserved_count, 0),
        evTickets.filter((t) => t.status === "USED").length,
      ),
      categories: rows,
    });
  },
);

app.use("/api", api);

// Unknown /api routes return JSON 404 rather than SPA HTML
app.use("/api", (_req, res) => {
  res.status(404).json({ detail: "Not found" });
});

// ---------------------------------------------------------------------------
// Frontend serving (Vite middleware in dev, static dist in production)
// ---------------------------------------------------------------------------

async function start() {
  const frontendRoot = path.resolve(__dirname, "frontend");
  const distDir = path.resolve(frontendRoot, "dist");

  if (!IS_PROD) {
    const frontendViteEntry = path.resolve(
      frontendRoot,
      "node_modules/vite/dist/node/index.js",
    );
    const viteModule = fs.existsSync(frontendViteEntry)
      ? await import(pathToFileURL(frontendViteEntry).href)
      : await import("vite");
    const createViteServer = viteModule.createServer as typeof import("vite").createServer;
    const vite = await createViteServer({
      root: frontendRoot,
      configFile: path.resolve(frontendRoot, "vite.config.ts"),
      server: { middlewareMode: true, allowedHosts: true, hmr: false },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distDir, "index.html"));
      });
    } else {
      console.warn("[EventTracker] frontend/dist not found; run `npm run build` first.");
    }
  }

  app.listen(PORT, HOST, () => {
    console.log(`[EventTracker] Listening on http://${HOST}:${PORT}`);
  });
}

start().catch((err) => {
  console.error("[EventTracker] Failed to start server:", err);
  process.exit(1);
});
