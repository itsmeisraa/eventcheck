/**
 * i18n-ready UI strings (English default).
 * Structured by domain so French / Arabic dictionaries can be plugged in cleanly later.
 */
export const STRINGS = {
  app: {
    name: "ESTIN – EventTracker",
    short: "ESTIN",
    tagline: "Free Campus Events & Participant Passes",
  },
  nav: {
    home: "Home",
    events: "Events",
    clubs: "Clubs",
    myPass: "My Pass",
    signIn: "Sign In",
    dashboard: "Dashboard",
  },
  events: {
    thisWeek: "This week on campus",
    listView: "List",
    calendarView: "Month calendar",
    allClubs: "All clubs",
    allTypes: "All event types",
    noEvents: "No matching events found.",
  },
  tickets: {
    title: "My Event Passes",
    empty: "No event passes yet",
    addToCalendar: "Add to calendar",
    downloadImage: "Download as image",
    share: "Share",
  },
  scanner: {
    confirmed: "Entry confirmed",
    alreadyUsed: "Already used",
    invalidSig: "Invalid signature",
    wrongEvent: "Wrong event",
    unauthorized: "Unauthorized",
    networkError: "Network error",
  },
} as const;
