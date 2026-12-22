import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  BarChart3,
  CalendarDays,
  Clock,
  MapPin,
  Plus,
  QrCode,
  RefreshCw,
  Save,
  Ticket as TicketIcon,
  Users,
} from "lucide-react";
import { ErrorBanner } from "../components/ErrorBanner";
import { PageSkeleton } from "../components/LoadingSkeleton";
import { EventTypeBadge, OutdoorBadge, SeatsBadge } from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../services/apiClient";
import { createCategory, createEvent, listEvents, updateCategory } from "../services/eventsApi";
import { getClubColor, THEME_TOKENS } from "../theme/colors";
import type { EventCreatePayload, EventItem, EventType, TicketCategory } from "../types/api";

const EVENT_TYPE_OPTIONS: { value: EventType; label: string }[] = [
  { value: "HACKATHON", label: "Hackathon" },
  { value: "CTF", label: "CTF" },
  { value: "DATATHON", label: "Datathon" },
  { value: "TRIP", label: "Trip" },
  { value: "HIKE", label: "Hike" },
  { value: "OTHER", label: "Other" },
];

function CategoryRow({
  eventId,
  category,
  onSaved,
}: {
  eventId: number;
  category: TicketCategory;
  onSaved: () => void;
}) {
  const [name, setName] = useState(category.name);
  const [quota, setQuota] = useState(String(category.quota));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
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
    setSaved(false);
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
      setSaved(true);
      onSaved();
      window.setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not update category.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSave}
      className="flex flex-col gap-3 rounded-xl bg-slate-50 p-3.5 dark:bg-[#0D162B]"
    >
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-[140px] flex-1">
          <label className="mb-1 block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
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
          <label className="mb-1 block text-[11px] font-semibold text-slate-500 dark:text-slate-400">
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
          {saving ? "Saving..." : saved ? "Saved" : "Save"}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
        <span>
          {category.reserved_count} reserved · {category.remaining} remaining of {category.quota}
        </span>
        {error && (
          <span className="font-medium text-rose-600 dark:text-rose-400">{error}</span>
        )}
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
      onAdded();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not add category.");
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
          placeholder="New category name (e.g. Standard)"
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
      {error && (
        <p className="w-full text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>
      )}
    </form>
  );
}

export function OrganizerDashboardPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const createFlag = searchParams.get("create") === "1";
  const titleInputRef = useRef<HTMLInputElement | null>(null);

  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingError, setLoadingError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [eventType, setEventType] = useState<EventType>("OTHER");
  const [venue, setVenue] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [isOutdoor, setIsOutdoor] = useState(false);
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [categoryName, setCategoryName] = useState("Standard");
  const [categoryQuota, setCategoryQuota] = useState("50");

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  const clubId = user?.club_id ?? null;

  const loadEvents = useCallback(
    async (silent = false) => {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setLoadingError(null);
      try {
        const all = await listEvents();
        setEvents(clubId ? all.filter((ev) => ev.club_id === clubId) : all);
      } catch (err) {
        setLoadingError(
          err instanceof ApiError ? err.message : "Could not load your events. Please retry.",
        );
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
    if (createFlag) {
      titleInputRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      titleInputRef.current?.focus({ preventScroll: true });
    }
  }, [createFlag]);

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setEventType("OTHER");
    setVenue("");
    setStartsAt("");
    setEndsAt("");
    setIsOutdoor(false);
    setLatitude("");
    setLongitude("");
    setCategoryName("Standard");
    setCategoryQuota("50");
  };

  const handleCreateEvent = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setFormError(null);
    setFormSuccess(null);

    const trimmedTitle = title.trim();
    const trimmedVenue = venue.trim();
    if (trimmedTitle.length < 3) {
      setFormError("Title must be at least 3 characters long.");
      return;
    }
    if (trimmedVenue.length < 2) {
      setFormError("Venue is required.");
      return;
    }
    if (!startsAt) {
      setFormError("Start date and time is required.");
      return;
    }
    const startDate = new Date(startsAt);
    if (Number.isNaN(startDate.getTime())) {
      setFormError("Start date and time is invalid.");
      return;
    }
    if (startDate.getTime() <= Date.now()) {
      setFormError("Start date and time must be in the future.");
      return;
    }
    if (endsAt) {
      const endDate = new Date(endsAt);
      if (Number.isNaN(endDate.getTime()) || endDate.getTime() < startDate.getTime()) {
        setFormError("End date and time must be after the start.");
        return;
      }
    }
    const hasLat = latitude.trim() !== "";
    const hasLng = longitude.trim() !== "";
    if (hasLat !== hasLng) {
      setFormError("Provide both latitude and longitude, or leave both empty.");
      return;
    }
    const latValue = hasLat ? Number(latitude) : null;
    const lngValue = hasLng ? Number(longitude) : null;
    if (latValue !== null && (!Number.isFinite(latValue) || latValue < -90 || latValue > 90)) {
      setFormError("Latitude must be a number between -90 and 90.");
      return;
    }
    if (lngValue !== null && (!Number.isFinite(lngValue) || lngValue < -180 || lngValue > 180)) {
      setFormError("Longitude must be a number between -180 and 180.");
      return;
    }

    const trimmedCategory = categoryName.trim();
    const parsedQuota = Number(categoryQuota);
    const wantsCategory = trimmedCategory !== "" || categoryQuota.trim() !== "";
    if (wantsCategory) {
      if (trimmedCategory.length < 2) {
        setFormError("Initial ticket category name must be at least 2 characters.");
        return;
      }
      if (!Number.isInteger(parsedQuota) || parsedQuota < 0) {
        setFormError("Initial ticket quota must be a whole number of 0 or more.");
        return;
      }
    }

    const payload: EventCreatePayload = {
      title: trimmedTitle,
      description: description.trim(),
      event_type: eventType,
      venue: trimmedVenue,
      starts_at: startDate.toISOString(),
      ends_at: endsAt ? new Date(endsAt).toISOString() : null,
      is_outdoor: isOutdoor,
      latitude: latValue,
      longitude: lngValue,
    };

    setSubmitting(true);
    try {
      const created = await createEvent(payload);
      let categoryWarning: string | null = null;
      if (wantsCategory) {
        try {
          await createCategory(created.id, { name: trimmedCategory, quota: parsedQuota });
        } catch (err) {
          categoryWarning =
            err instanceof ApiError
              ? err.message
              : "The event was created, but the ticket category could not be added.";
        }
      }
      resetForm();
      setFormSuccess(
        categoryWarning
          ? `"${created.title}" was created, but the category failed: ${categoryWarning}`
          : `"${created.title}" is live. Students can now reserve passes.`,
      );
      await loadEvents(true);
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Could not create the event.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <PageSkeleton />;
  if (loadingError) return <ErrorBanner message={loadingError} onRetry={() => void loadEvents()} />;

  const clubColor = user?.club
    ? getClubColor(user.club.name, user.club.color)
    : getClubColor("", "#1D4ED8");

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            {user?.club ? `${user.club.name} Events` : "Organizer Overview"}
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {user?.club
              ? "Publish new events for your club, then manage each ticket category's quota."
              : "Your account is not attached to a club yet. Contact an admin to be assigned."}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadEvents(true)}
          disabled={refreshing}
          className={`px-3.5 py-2 text-xs ${THEME_TOKENS.secondaryButton}`}
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {/* Create Event Form */}
      <section className={`overflow-hidden ${THEME_TOKENS.surfaceCard}`}>
        <div className="h-1.5 w-full" style={{ backgroundColor: clubColor }} />
        <div className="p-5 sm:p-6">
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-9 w-9 items-center justify-center rounded-xl text-white"
              style={{ backgroundColor: clubColor }}
            >
              <Plus className="h-5 w-5" />
            </span>
            <div>
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Create a new event
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Free entry · students reserve a pass with one category quota.
              </p>
            </div>
          </div>

          {formError && (
            <div className="mt-4">
              <ErrorBanner message={formError} />
            </div>
          )}
          {formSuccess && (
            <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50/90 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-200">
              {formSuccess}
            </div>
          )}

          <form onSubmit={handleCreateEvent} className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label
                  htmlFor="ev-title"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Title
                </label>
                <input
                  id="ev-title"
                  ref={titleInputRef}
                  type="text"
                  required
                  minLength={3}
                  maxLength={160}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. ByteCraft Spring Hackathon"
                  className={`${THEME_TOKENS.inputBase} px-4 py-2.5`}
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="ev-description"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Description <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <textarea
                  id="ev-description"
                  rows={3}
                  maxLength={5000}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What should students expect?"
                  className={`${THEME_TOKENS.inputBase} px-4 py-2.5`}
                />
              </div>

              <div>
                <label
                  htmlFor="ev-type"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Event type
                </label>
                <select
                  id="ev-type"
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
                <label
                  htmlFor="ev-venue"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Venue
                </label>
                <input
                  id="ev-venue"
                  type="text"
                  required
                  minLength={2}
                  maxLength={200}
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  placeholder="e.g. ESTIN Main Auditorium"
                  className={`${THEME_TOKENS.inputBase} px-4 py-2.5`}
                />
              </div>

              <div>
                <label
                  htmlFor="ev-starts"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Starts at
                </label>
                <input
                  id="ev-starts"
                  type="datetime-local"
                  required
                  value={startsAt}
                  onChange={(e) => setStartsAt(e.target.value)}
                  className={`${THEME_TOKENS.inputBase} px-4 py-2.5`}
                />
              </div>

              <div>
                <label
                  htmlFor="ev-ends"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Ends at <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <input
                  id="ev-ends"
                  type="datetime-local"
                  value={endsAt}
                  onChange={(e) => setEndsAt(e.target.value)}
                  className={`${THEME_TOKENS.inputBase} px-4 py-2.5`}
                />
              </div>

              <div className="sm:col-span-2">
                <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700 dark:border-slate-700 dark:bg-[#0D162B] dark:text-slate-200">
                  <input
                    type="checkbox"
                    checked={isOutdoor}
                    onChange={(e) => setIsOutdoor(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-[#1D4ED8] focus:ring-blue-500/40 dark:border-slate-600"
                  />
                  Outdoor event (enables weather forecast for attendees)
                </label>
              </div>
            </div>

            <details className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-700 dark:bg-[#0D162B]">
              <summary className="cursor-pointer text-xs font-semibold text-slate-600 dark:text-slate-300">
                Optional coordinates (for outdoor weather forecast)
              </summary>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="ev-lat"
                    className="mb-1 block text-[11px] font-semibold text-slate-500 dark:text-slate-400"
                  >
                    Latitude
                  </label>
                  <input
                    id="ev-lat"
                    type="number"
                    step="any"
                    min={-90}
                    max={90}
                    value={latitude}
                    onChange={(e) => setLatitude(e.target.value)}
                    placeholder="35.6971"
                    className={`${THEME_TOKENS.inputBase} px-3.5 py-2`}
                  />
                </div>
                <div>
                  <label
                    htmlFor="ev-lng"
                    className="mb-1 block text-[11px] font-semibold text-slate-500 dark:text-slate-400"
                  >
                    Longitude
                  </label>
                  <input
                    id="ev-lng"
                    type="number"
                    step="any"
                    min={-180}
                    max={180}
                    value={longitude}
                    onChange={(e) => setLongitude(e.target.value)}
                    placeholder="-0.6301"
                    className={`${THEME_TOKENS.inputBase} px-3.5 py-2`}
                  />
                </div>
              </div>
            </details>

            <div className="rounded-xl border border-dashed border-slate-300 p-4 dark:border-slate-700">
              <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                First ticket category
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="ev-cat-name"
                    className="mb-1 block text-[11px] font-semibold text-slate-500 dark:text-slate-400"
                  >
                    Name
                  </label>
                  <input
                    id="ev-cat-name"
                    type="text"
                    value={categoryName}
                    onChange={(e) => setCategoryName(e.target.value)}
                    placeholder="Standard"
                    className={`${THEME_TOKENS.inputBase} px-3.5 py-2`}
                  />
                </div>
                <div>
                  <label
                    htmlFor="ev-cat-quota"
                    className="mb-1 block text-[11px] font-semibold text-slate-500 dark:text-slate-400"
                  >
                    Seat quota
                  </label>
                  <input
                    id="ev-cat-quota"
                    type="number"
                    min={0}
                    step={1}
                    value={categoryQuota}
                    onChange={(e) => setCategoryQuota(e.target.value)}
                    placeholder="50"
                    className={`${THEME_TOKENS.inputBase} px-3.5 py-2`}
                  />
                </div>
              </div>
              <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                Leave the name empty to publish the event without a category (you can add one
                later).
              </p>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className={`w-full px-5 py-2.5 text-sm ${THEME_TOKENS.primaryButton}`}
            >
              <Plus className="h-4 w-4" />
              {submitting ? "Publishing event..." : "Publish event"}
            </button>
          </form>
        </div>
      </section>

      {/* Existing Events */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Published events
          </h3>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {events.length}
          </span>
        </div>

        {events.length === 0 ? (
          <div className={`${THEME_TOKENS.surfaceCard} px-6 py-10 text-center`}>
            <CalendarDays className="mx-auto h-10 w-10 text-slate-300 dark:text-slate-600" />
            <h4 className="font-display mt-3 text-base font-bold text-slate-900 dark:text-white">
              No events yet
            </h4>
            <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
              Use the form above to publish your club&apos;s first event and ticket category.
            </p>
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
                          <h4 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                            {ev.title}
                          </h4>
                          <EventTypeBadge type={ev.event_type} />
                          {ev.is_outdoor && <OutdoorBadge />}
                          <SeatsBadge remaining={ev.total_remaining} />
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                          <span className="inline-flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5" />
                            {new Date(ev.starts_at).toLocaleString()}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5" />
                            {ev.venue}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Users className="h-3.5 w-3.5" />
                            {ev.total_reserved} / {ev.total_quota} reserved
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/events/${ev.id}`}
                          className={`px-3.5 py-2 text-xs ${THEME_TOKENS.secondaryButton}`}
                        >
                          Public page
                        </Link>
                        <Link
                          to={`/dashboard?event=${ev.id}`}
                          className={`px-3.5 py-2 text-xs ${THEME_TOKENS.secondaryButton}`}
                        >
                          <BarChart3 className="h-3.5 w-3.5" />
                          Analytics
                        </Link>
                        <Link
                          to={`/scanner?event=${ev.id}`}
                          className={`px-3.5 py-2 text-xs ${THEME_TOKENS.primaryButton}`}
                        >
                          <QrCode className="h-3.5 w-3.5" />
                          Scan
                        </Link>
                      </div>
                    </div>

                    <div className="mt-5 space-y-3">
                      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        <TicketIcon className="h-3.5 w-3.5" />
                        Ticket categories ({ev.categories.length})
                      </div>

                      {ev.categories.length === 0 ? (
                        <p className="rounded-xl bg-amber-50 px-4 py-3 text-xs font-medium text-amber-800 dark:bg-amber-500/10 dark:text-amber-200">
                          No categories yet — students cannot reserve until you add at least one.
                        </p>
                      ) : (
                        ev.categories.map((cat) => (
                          <CategoryRow
                            key={cat.id}
                            eventId={ev.id}
                            category={cat}
                            onSaved={() => void loadEvents(true)}
                          />
                        ))
                      )}

                      <AddCategoryForm eventId={ev.id} onAdded={() => void loadEvents(true)} />
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
