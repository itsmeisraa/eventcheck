import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Clock,
  Globe,
  MapPin,
  Plus,
  QrCode,
  RefreshCw,
  Save,
  Ticket as TicketIcon,
  Users,
} from "lucide-react";
import { AgentGate } from "../components/AgentGate";
import { ClubLogo } from "../components/ClubBadge";
import { EditorialPageHero } from "../components/EditorialPageHero";
import { ErrorBanner } from "../components/ErrorBanner";
import { PageSkeleton } from "../components/LoadingSkeleton";
import {
  EventTypeBadge,
  ExternalBadge,
  OutdoorBadge,
  SeatsBadge,
  TicketStatusBadge,
} from "../components/StatusBadge";
import { useToast } from "../components/ToastProvider";
import { useAuth } from "../context/AuthContext";
import {
  createCategory,
  createEvent,
  listEventReservations,
  listEvents,
  updateCategory,
} from "../services/eventsApi";
import { formatDzd, getClubColor, THEME_TOKENS } from "../theme/colors";
import type {
  EventCreatePayload,
  EventItem,
  EventReservationRow,
  EventType,
  TicketCategory,
} from "../types/api";

const EVENT_TYPE_OPTIONS: { value: EventType; label: string }[] = [
  { value: "HACKATHON", label: "Hackathon" },
  { value: "CTF", label: "CTF" },
  { value: "DATATHON", label: "Datathon" },
  { value: "TRIP", label: "Trip" },
  { value: "HIKE", label: "Hike" },
  { value: "OTHER", label: "Other" },
];

type TabKey = "overview" | "events" | "reservations";

function extractErr(err: unknown, fallback: string): string {
  if (err && typeof err === "object" && "message" in err && typeof err.message === "string") {
    return err.message;
  }
  return fallback;
}

function CategoryRow({
  eventId,
  category,
  onSaved,
}: {
  eventId: number;
  category: TicketCategory;
  onSaved: () => void;
}) {
  const { toast } = useToast();
  const [name, setName] = useState(category.name);
  const [quota, setQuota] = useState(String(category.quota));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setName(category.name);
    setQuota(String(category.quota));
  }, [category.name, category.quota]);

  const trimmedName = name.trim();
  const parsedQuota = Number(quota);
  const quotaValid = Number.isInteger(parsedQuota) && parsedQuota >= 0;
  const dirty = trimmedName !== category.name || parsedQuota !== category.quota;

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setError(null);
    if (trimmedName.length < 2) {
      setError("Category name must be at least 2 characters.");
      return;
    }
    if (!quotaValid) {
      setError("Quota must be a whole number of 0 or more.");
      return;
    }
    if (parsedQuota < category.reserved_count) {
      setError(`Quota cannot be lower than the ${category.reserved_count} already reserved.`);
      return;
    }
    setSaving(true);
    try {
      await updateCategory(eventId, category.id, { name: trimmedName, quota: parsedQuota });
      toast("Category updated", "success");
      onSaved();
    } catch (err) {
      setError(extractErr(err, "Could not update category."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSave}
      className="flex flex-col gap-2.5 border-t border-[#E8DFCB] pt-3.5 first:border-t-0 first:pt-0 dark:border-[#232C4D]"
    >
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-[140px] flex-1">
          <label className="mb-1 block text-[11px] font-semibold text-[#5D6485] dark:text-[#98A3C7]">
            Category name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={`${THEME_TOKENS.inputBase} px-3 py-2 text-sm`}
          />
        </div>
        <div className="w-28">
          <label className="mb-1 block text-[11px] font-semibold text-[#5D6485] dark:text-[#98A3C7]">
            Quota
          </label>
          <input
            type="number"
            min={0}
            step={1}
            value={quota}
            onChange={(e) => setQuota(e.target.value)}
            className={`${THEME_TOKENS.inputBase} px-3 py-2 text-sm`}
          />
        </div>
        <button
          type="submit"
          disabled={saving || !dirty}
          className={`px-4 py-2 text-xs ${THEME_TOKENS.primaryButton}`}
        >
          <Save className="h-3.5 w-3.5" />
          {saving ? "Saving..." : "Save"}
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5D6485] dark:text-[#98A3C7]">
        <span className="tabular-nums">
          {category.reserved_count} reserved · {category.remaining} remaining of {category.quota}
        </span>
        {error && <span className="font-medium text-[#D6423A]">{error}</span>}
      </div>
    </form>
  );
}

function AddCategoryForm({
  eventId,
  onAdded,
}: {
  eventId: number;
  onAdded: () => void;
}) {
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [quota, setQuota] = useState("30");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setError(null);
    const trimmed = name.trim();
    const parsedQuota = Number(quota);
    if (trimmed.length < 2) {
      setError("Category name must be at least 2 characters.");
      return;
    }
    if (!Number.isInteger(parsedQuota) || parsedQuota < 0) {
      setError("Quota must be a whole number of 0 or more.");
      return;
    }
    setSaving(true);
    try {
      await createCategory(eventId, { name: trimmed, quota: parsedQuota });
      setName("");
      setQuota("30");
      toast("Category added", "success");
      onAdded();
    } catch (err) {
      setError(extractErr(err, "Could not add category."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-2.5 pt-1">
      <div className="min-w-[140px] flex-1">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="New category (e.g. Member, Staff)"
          aria-label="New category name"
          className={`${THEME_TOKENS.inputBase} px-3 py-2 text-sm`}
        />
      </div>
      <div className="w-28">
        <input
          type="number"
          min={0}
          step={1}
          value={quota}
          onChange={(e) => setQuota(e.target.value)}
          placeholder="Quota"
          aria-label="New category quota"
          className={`${THEME_TOKENS.inputBase} px-3 py-2 text-sm`}
        />
      </div>
      <button
        type="submit"
        disabled={saving || !name.trim()}
        className={`px-3.5 py-2 text-xs ${THEME_TOKENS.secondaryButton}`}
      >
        <Plus className="h-3.5 w-3.5" />
        {saving ? "Adding..." : "Add category"}
      </button>
      {error && <p className="w-full text-xs font-medium text-[#D6423A]">{error}</p>}
    </form>
  );
}

export function OrganizerDashboardPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [searchParams] = useSearchParams();
  const initialTab: TabKey = searchParams.get("create") === "1" ? "events" : "overview";

  const [tab, setTab] = useState<TabKey>(initialTab);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingError, setLoadingError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Reservations tab
  const [selectedEventId, setSelectedEventId] = useState<number | null>(null);
  const [reservations, setReservations] = useState<EventReservationRow[]>([]);
  const [resLoading, setResLoading] = useState(false);

  // Create form
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [eventType, setEventType] = useState<EventType>("OTHER");
  const [venue, setVenue] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [isOutdoor, setIsOutdoor] = useState(false);
  const [openToExternal, setOpenToExternal] = useState(true);
  const [budgetDzd, setBudgetDzd] = useState("50000");
  const [categoryName, setCategoryName] = useState("Participant");
  const [categoryQuota, setCategoryQuota] = useState("60");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const clubId = user?.club_id ?? null;

  const loadEvents = useCallback(
    async (silent = false) => {
      if (silent) setRefreshing(true);
      else setLoading(true);
      setLoadingError(null);
      try {
        const all = await listEvents();
        const mine = clubId ? all.filter((ev) => ev.club_id === clubId) : all;
        setEvents(mine);
        setSelectedEventId((prev) => (prev && mine.some((e) => e.id === prev) ? prev : mine[0]?.id ?? null));
      } catch (err) {
        setLoadingError(extractErr(err, "Could not load your events. Please retry."));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [clubId],
  );

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  useEffect(() => {
    if (tab !== "reservations" || !selectedEventId) return;
    let cancelled = false;
    setResLoading(true);
    listEventReservations(selectedEventId)
      .then((rows) => {
        if (!cancelled) setReservations(rows);
      })
      .catch(() => {
        if (!cancelled) setReservations([]);
      })
      .finally(() => {
        if (!cancelled) setResLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [tab, selectedEventId]);

  const handleCreateEvent = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setFormError(null);

    if (title.trim().length < 3) {
      setFormError("Title must be at least 3 characters.");
      return;
    }
    if (venue.trim().length < 2) {
      setFormError("Venue is required.");
      return;
    }
    if (!startsAt) {
      setFormError("Start date and time is required.");
      return;
    }
    const cleanBudget = budgetDzd.replace(/[^0-9]/g, "") || "0";

    const payload: EventCreatePayload = {
      title: title.trim(),
      description: description.trim(),
      event_type: eventType,
      venue: venue.trim(),
      starts_at: new Date(startsAt).toISOString(),
      is_outdoor: isOutdoor,
      open_to_external: openToExternal,
      budget_dzd: cleanBudget,
    };

    setSubmitting(true);
    try {
      const created = await createEvent(payload);
      if (categoryName.trim().length >= 2) {
        const parsedQuota = Number(categoryQuota);
        await createCategory(created.id, {
          name: categoryName.trim(),
          quota: Number.isInteger(parsedQuota) && parsedQuota >= 0 ? parsedQuota : 50,
        });
      }
      setTitle("");
      setDescription("");
      setVenue("");
      setStartsAt("");
      setIsOutdoor(false);
      setOpenToExternal(true);
      toast(`"${created.title}" published!`, "success");
      await loadEvents(true);
    } catch (err) {
      setFormError(extractErr(err, "Could not create event."));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <PageSkeleton />;
  if (loadingError) return <ErrorBanner message={loadingError} onRetry={() => void loadEvents()} />;

  const clubColor = getClubColor(user?.club?.name || "", user?.club?.color);
  const totalReserved = events.reduce((acc, ev) => acc + ev.total_reserved, 0);
  const totalQuota = events.reduce((acc, ev) => acc + ev.total_quota, 0);

  return (
    <div className="space-y-6">
      <EditorialPageHero
        accentColor={clubColor}
        eyebrow={user?.club ? `${user.club.name} · Club management` : "Club management"}
        title={user?.club ? `${user.club.name} Organizer Portal` : "Organizer Portal"}
        description="Publish free events, manage seat quotas and external student access, and monitor door check-in lists."
        icon={
          user?.club ? (
            <ClubLogo
              name={user.club.name}
              fallbackColor={clubColor}
              sizeClass="h-12 w-12 rounded-xl"
            />
          ) : (
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#0A9B7E]/10 text-[#0A9B7E]">
              <CalendarDays className="h-6 w-6" />
            </div>
          )
        }
        stats={[
          { label: "Published events", value: events.length, accent: true },
          { label: "Seats reserved", value: totalReserved },
          { label: "Total capacity", value: totalQuota },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <Link to="/scanner" className={`px-4 py-2 text-xs ${THEME_TOKENS.primaryButton}`}>
              <QrCode className="h-3.5 w-3.5" />
              Door Scanner
            </Link>
            <Link to="/dashboard" className={`px-4 py-2 text-xs ${THEME_TOKENS.secondaryButton}`}>
              <BarChart3 className="h-3.5 w-3.5" />
              Finance
            </Link>
            <button
              type="button"
              onClick={() => void loadEvents(true)}
              disabled={refreshing}
              className={`px-4 py-2 text-xs ${THEME_TOKENS.secondaryButton}`}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
        }
      />

      {/* Tabs */}
      <div className="flex gap-1 border-b border-[#E8DFCB] dark:border-[#232C4D]">
        {(
          [
            { key: "overview", label: "Overview" },
            { key: "events", label: `Events (${events.length})` },
            { key: "reservations", label: "Reservations" },
          ] as { key: TabKey; label: string }[]
        ).map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={`border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
              tab === item.key
                ? "border-[#14B8A0] text-[#141A45] dark:border-[#2DD4B5] dark:text-[#EAF0FF]"
                : "border-transparent text-[#5D6485] hover:text-[#141A45] dark:text-[#98A3C7] dark:hover:text-[#EAF0FF]"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className={`${THEME_TOKENS.surfaceCard} p-5`}>
              <span className="text-xs font-semibold text-[#5D6485] dark:text-[#98A3C7]">
                Published events
              </span>
              <div className="mt-1 font-display text-3xl font-bold tabular-nums text-[#141A45] dark:text-[#EAF0FF]">
                {events.length}
              </div>
            </div>
            <div className={`${THEME_TOKENS.surfaceCard} p-5`}>
              <span className="text-xs font-semibold text-[#5D6485] dark:text-[#98A3C7]">
                Reserved seats
              </span>
              <div className="mt-1 font-display text-3xl font-bold tabular-nums text-[#0B8F78] dark:text-[#2DD4B5]">
                {totalReserved}
                <span className="ml-1.5 text-sm font-medium text-[#5D6485] dark:text-[#98A3C7]">
                  / {totalQuota}
                </span>
              </div>
            </div>
            <div className={`${THEME_TOKENS.surfaceCard} p-5`}>
              <span className="text-xs font-semibold text-[#5D6485] dark:text-[#98A3C7]">
                Open to external students
              </span>
              <div className="mt-1 font-display text-3xl font-bold tabular-nums text-[#141A45] dark:text-[#EAF0FF]">
                {events.filter((e) => e.open_to_external !== false).length}
              </div>
            </div>
          </div>

          <AgentGate
            subject="Access policy review"
            title="Allow visiting students outside ESTIN?"
            description="Let external university students reserve remaining free seats with a verified QR ticket."
            scopes={[
              { value: "event", label: "Next event" },
              { value: "club", label: "All club events" },
            ]}
            allowLabel="Allow access"
            denyLabel="ESTIN only"
            onAllow={(scope) =>
              toast(
                scope === "club"
                  ? "External students allowed across your club events."
                  : "External students allowed for your next event.",
                "success",
              )
            }
            onDeny={(scope) =>
              toast(
                scope === "club"
                  ? "Restricted all club events to ESTIN students."
                  : "Restricted your next event to ESTIN students.",
                "info",
              )
            }
            onUndo={() => toast("Policy decision reverted.", "info")}
          />

          <div className={`p-5 sm:p-6 ${THEME_TOKENS.surfaceCard}`}>
            <h3 className="font-display text-base font-bold text-[#141A45] dark:text-[#EAF0FF]">
              Quick Event Directory
            </h3>
            <div className="mt-4 divide-y divide-[#E8DFCB] dark:divide-[#232C4D]">
              {events.map((ev) => (
                <div
                  key={ev.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-sm font-bold text-[#141A45] dark:text-[#EAF0FF]">
                        {ev.title}
                      </span>
                      <SeatsBadge remaining={ev.total_remaining} total={ev.total_quota} />
                    </div>
                    <p className="mt-0.5 text-xs text-[#5D6485] dark:text-[#98A3C7]">
                      {new Date(ev.starts_at).toLocaleDateString()} · {ev.venue} · Budget{" "}
                      {formatDzd(ev.budget_dzd || "0")}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedEventId(ev.id);
                        setTab("reservations");
                      }}
                      className={`px-3 py-1.5 text-xs ${THEME_TOKENS.secondaryButton}`}
                    >
                      <Users className="h-3.5 w-3.5" />
                      Attendees
                    </button>
                    <Link
                      to={`/scanner?event=${ev.id}`}
                      className={`px-3 py-1.5 text-xs ${THEME_TOKENS.primaryButton}`}
                    >
                      <QrCode className="h-3.5 w-3.5" />
                      Scan
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === "events" && (
        <div className="space-y-6">
          {/* Create Event Form */}
          <section className={`overflow-hidden ${THEME_TOKENS.surfaceCard}`}>
            <div className="h-1.5 w-full" style={{ backgroundColor: clubColor }} />
            <div className="p-5 sm:p-6">
              <h3 className="font-display text-lg font-bold text-[#141A45] dark:text-[#EAF0FF]">
                Create a new event
              </h3>
              <p className="mt-0.5 text-xs text-[#5D6485] dark:text-[#98A3C7]">
                Events are free. Set seat quotas and whether external students can attend.
              </p>

              {formError && (
                <div className="mt-4">
                  <ErrorBanner message={formError} />
                </div>
              )}

              <form onSubmit={handleCreateEvent} className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-[#141A45] dark:text-[#EAF0FF]">
                    Title
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. ByteCraft Autumn Hackathon"
                    className={`${THEME_TOKENS.inputBase} px-3.5 py-2.5`}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-[#141A45] dark:text-[#EAF0FF]">
                    Description
                  </label>
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="What should students know before reserving?"
                    className={`${THEME_TOKENS.inputBase} px-3.5 py-2`}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#141A45] dark:text-[#EAF0FF]">
                    Event type
                  </label>
                  <select
                    value={eventType}
                    onChange={(e) => setEventType(e.target.value as EventType)}
                    className={`${THEME_TOKENS.inputBase} px-3.5 py-2.5`}
                  >
                    {EVENT_TYPE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#141A45] dark:text-[#EAF0FF]">
                    Venue
                  </label>
                  <input
                    type="text"
                    required
                    value={venue}
                    onChange={(e) => setVenue(e.target.value)}
                    placeholder="ESTIN Main Auditorium"
                    className={`${THEME_TOKENS.inputBase} px-3.5 py-2.5`}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#141A45] dark:text-[#EAF0FF]">
                    Starts at
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={startsAt}
                    onChange={(e) => setStartsAt(e.target.value)}
                    className={`${THEME_TOKENS.inputBase} px-3.5 py-2.5`}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#141A45] dark:text-[#EAF0FF]">
                    Budget (DZD, integer)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={budgetDzd}
                    onChange={(e) => setBudgetDzd(e.target.value.replace(/[^0-9]/g, ""))}
                    placeholder="50000"
                    className={`${THEME_TOKENS.inputBase} px-3.5 py-2.5`}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#141A45] dark:text-[#EAF0FF]">
                    First category name
                  </label>
                  <input
                    type="text"
                    value={categoryName}
                    onChange={(e) => setCategoryName(e.target.value)}
                    className={`${THEME_TOKENS.inputBase} px-3.5 py-2.5`}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#141A45] dark:text-[#EAF0FF]">
                    Initial seat quota
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={categoryQuota}
                    onChange={(e) => setCategoryQuota(e.target.value)}
                    className={`${THEME_TOKENS.inputBase} px-3.5 py-2.5`}
                  />
                </div>

                <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#E8DFCB] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#0F1B44] transition hover:border-[#0A9B7E]/40 dark:border-[#232C4D] dark:bg-[#0B1020] dark:text-[#EAF0FF]">
                  <input
                    type="checkbox"
                    checked={isOutdoor}
                    onChange={(e) => setIsOutdoor(e.target.checked)}
                    className="h-4 w-4 accent-[#0A9B7E]"
                  />
                  Outdoor event (weather forecast)
                </label>

                <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#E8DFCB] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#0F1B44] transition hover:border-[#0A9B7E]/40 dark:border-[#232C4D] dark:bg-[#0B1020] dark:text-[#EAF0FF]">
                  <input
                    type="checkbox"
                    checked={openToExternal}
                    onChange={(e) => setOpenToExternal(e.target.checked)}
                    className="h-4 w-4 accent-[#0A9B7E]"
                  />
                  <Globe className="h-3.5 w-3.5 text-[#0A9B7E] dark:text-[#2DD4B5]" />
                  Open to external students
                </label>

                <div className="sm:col-span-2">
                  <button
                    type="submit"
                    disabled={submitting}
                    className={`w-full px-5 py-2.5 text-sm ${THEME_TOKENS.primaryButton}`}
                  >
                    <Plus className="h-4 w-4" />
                    {submitting ? "Publishing..." : "Publish event"}
                  </button>
                </div>
              </form>
            </div>
          </section>

          {/* Existing Events & Category Editors */}
          {events.length === 0 ? (
            <div className={`${THEME_TOKENS.surfaceCard} px-6 py-10 text-center`}>
              <CalendarDays className="mx-auto h-10 w-10 text-[#5D6485]/40" />
              <p className="mt-2 text-sm text-[#5D6485] dark:text-[#98A3C7]">No events yet.</p>
            </div>
          ) : (
            <div className="space-y-5">
              {events.map((ev) => {
                const color = getClubColor(ev.club.name, ev.club.color);
                return (
                  <article key={ev.id} className={`overflow-hidden ${THEME_TOKENS.surfaceCard}`}>
                    <div className="h-1.5 w-full" style={{ backgroundColor: color }} />
                    <div className="p-5 sm:p-6">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="font-display text-lg font-bold text-[#0F1B44] dark:text-[#EAF0FF]">
                              {ev.title}
                            </h4>
                            <EventTypeBadge type={ev.event_type} />
                            {ev.is_outdoor && <OutdoorBadge />}
                            {ev.open_to_external && (
                              <span className="inline-flex items-center gap-1 rounded-full border border-[#E8DFCB] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#0F1B44] dark:border-[#232C4D] dark:bg-[#0B1020] dark:text-[#EAF0FF]">
                                <Globe className="h-3 w-3 text-[#0A9B7E] dark:text-[#2DD4B5]" />
                                External open
                              </span>
                            )}
                            <SeatsBadge remaining={ev.total_remaining} total={ev.total_quota} />
                          </div>
                          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5D6485] dark:text-[#98A3C7]">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3.5 w-3.5" />
                              {new Date(ev.starts_at).toLocaleString()}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5" />
                              {ev.venue}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Users className="h-3.5 w-3.5" />
                              {ev.total_reserved} / {ev.total_quota} reserved
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            to={`/events/${ev.id}`}
                            className={`px-3 py-1.5 text-xs ${THEME_TOKENS.secondaryButton}`}
                          >
                            Public page
                          </Link>
                          <Link
                            to={`/dashboard?event=${ev.id}`}
                            className={`px-3 py-1.5 text-xs ${THEME_TOKENS.secondaryButton}`}
                          >
                            <BarChart3 className="h-3.5 w-3.5" />
                            Finance
                          </Link>
                          <Link
                            to={`/scanner?event=${ev.id}`}
                            className={`px-3 py-1.5 text-xs ${THEME_TOKENS.primaryButton}`}
                          >
                            <QrCode className="h-3.5 w-3.5" />
                            Scan
                          </Link>
                        </div>
                      </div>

                      <div className="mt-5 space-y-3">
                        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#5D6485] dark:text-[#98A3C7]">
                          <TicketIcon className="h-3.5 w-3.5" />
                          Ticket Categories ({ev.categories.length})
                        </div>
                        {ev.categories.map((cat) => (
                          <CategoryRow
                            key={cat.id}
                            eventId={ev.id}
                            category={cat}
                            onSaved={() => void loadEvents(true)}
                          />
                        ))}
                        <AddCategoryForm eventId={ev.id} onAdded={() => void loadEvents(true)} />
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === "reservations" && (
        <div className={`p-5 sm:p-6 ${THEME_TOKENS.surfaceCard}`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-bold text-[#141A45] dark:text-[#EAF0FF]">
                Event Reservations
              </h3>
              <p className="text-xs text-[#5D6485] dark:text-[#98A3C7]">
                Includes external student badge and institution
              </p>
            </div>
            <select
              value={selectedEventId ? String(selectedEventId) : ""}
              onChange={(e) => setSelectedEventId(Number(e.target.value))}
              className={`${THEME_TOKENS.inputBase} px-3 py-2 text-sm sm:w-72`}
            >
              {events.map((ev) => (
                <option key={ev.id} value={String(ev.id)}>
                  {ev.title}
                </option>
              ))}
            </select>
          </div>

          {resLoading ? (
            <div className="mt-5 space-y-2">
              <div className="ec-skeleton h-10 rounded-lg" />
              <div className="ec-skeleton h-10 rounded-lg" />
              <div className="ec-skeleton h-10 rounded-lg" />
            </div>
          ) : reservations.length === 0 ? (
            <p className="mt-6 text-sm text-[#5D6485] dark:text-[#98A3C7]">
              No reservations for this event yet.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E8DFCB] text-xs text-[#5D6485] dark:border-[#232C4D] dark:text-[#98A3C7]">
                  <tr>
                    <th className="py-3 pr-4 font-semibold">Attendee</th>
                    <th className="py-3 pr-4 font-semibold">Institution</th>
                    <th className="py-3 pr-4 font-semibold">Category</th>
                    <th className="py-3 pr-4 font-semibold">Status</th>
                    <th className="py-3 font-semibold">Checked in</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8DFCB] dark:divide-[#232C4D]">
                  {reservations.map((row) => (
                    <tr key={row.ticket_id}>
                      <td className="py-3 pr-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-[#141A45] dark:text-[#EAF0FF]">
                            {row.participant_name}
                          </span>
                          {row.is_estin === false && <ExternalBadge />}
                        </div>
                        <div className="text-xs text-[#5D6485] dark:text-[#98A3C7]">
                          {row.participant_email}
                        </div>
                      </td>
                      <td className="py-3 pr-4 text-xs text-[#5D6485] dark:text-[#98A3C7]">
                        {row.institution || (row.is_estin === false ? "External" : "ESTIN Amizour")}
                      </td>
                      <td className="py-3 pr-4 text-xs font-medium text-[#141A45] dark:text-[#EAF0FF]">
                        {row.category_name}
                      </td>
                      <td className="py-3 pr-4">
                        <TicketStatusBadge status={row.status} />
                      </td>
                      <td className="py-3 text-xs text-[#5D6485] tabular-nums dark:text-[#98A3C7]">
                        {row.used_at ? (
                          <span className="inline-flex items-center gap-1 text-[#0B8F78] dark:text-[#2DD4B5]">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {new Date(row.used_at).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                              hour12: false,
                            })}
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
