/**
 * i18n-ready English UI string dictionary for EventCheck.
 * Centralizes brand copy, error labels, and key action text.
 */
export const EN = {
  brand: {
    name: "EventCheck",
    forEstin: "for ESTIN",
    tagline: "Free campus events, QR passes, and club insights.",
  },
  nav: {
    home: "Home",
    events: "Events",
    clubs: "Clubs",
    myTickets: "My Tickets",
    overview: "Overview",
    finance: "Finance",
    scanner: "Scanner",
    adminClubs: "Clubs Overview",
    signIn: "Sign in",
    signOut: "Sign out",
  },
  auth: {
    loginTitle: "Sign in to EventCheck",
    loginSubtitle: "Reserve free passes, manage events, scan tickets, and track club budgets.",
    registerTitle: "Create your account",
    registerSubtitle: "Participant accounts can reserve one free pass per event.",
    studyAtEstin: "I study at ESTIN",
    institutionLabel: "Institution",
    institutionPlaceholder: "e.g., University of Béjaïa (Abderrahmane Mira)",
  },
  ticket: {
    free: "Free",
    valid: "VALID",
    used: "USED",
    checkedIn: "CHECKED IN",
    addToCalendar: "Add to calendar",
    downloadImage: "Download image",
    share: "Share",
    flipToQr: "Flip for QR",
    flipToDetails: "Show details",
  },
  scanner: {
    title: "Entrance Check-in",
    subtitle:
      "Green confirmation appears only after the backend validates and marks the ticket USED.",
    alreadyUsed: "Already scanned",
    wrongClub: "Wrong club",
    wrongEvent: "Wrong event",
    invalidSignature: "Invalid signature",
    unauthorized: "Unauthorized",
    networkError: "Network error",
  },
  finance: {
    title: "Club Finance & Insights",
    readOnlyBadge: "Admin · Read-only",
    overspending: "Over budget",
    withinBudget: "Within budget",
    currency: "DZD",
  },
  common: {
    loading: "Loading...",
    retry: "Retry",
    cancel: "Cancel",
    save: "Save",
    reset: "Reset",
    close: "Close",
    sampleNotice: "SAMPLE: replace with real info",
  },
} as const;
