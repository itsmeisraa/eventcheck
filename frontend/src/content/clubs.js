// SAMPLE: replace with real info before final public release.
// All club text, team members, galleries, and social links live here.
// Events, reservation counts, and budgets ALWAYS come from the API layer.

export const CLUB_CONTENT = {
  bytecraft: {
    slug: "bytecraft",
    name: "ByteCraft",
    accentColor: "#2BA5C9",
    // SAMPLE: replace with real info
    tagline: "Software engineering, open-source tools, and student hackathons at ESTIN.",
    about:
      "SAMPLE: ByteCraft is ESTIN's software engineering and web development club. Students collaborate on hackathons, design systems, and peer-led workshops throughout the academic year.",
    mission:
      "SAMPLE: Help every student bridge classroom theory and shipping reliable software in teams.",
    famousEvents: ["ByteCraft Winter Hackathon", "Web & API Bootcamp", "Open-Source Weekend"],
    team: [
      { name: "Yanis Boudiaf", role: "Club President (Sample)" },
      { name: "Amel Kaci", role: "Technical Lead (Sample)" },
      { name: "Sofiane Merabet", role: "Events Coordinator (Sample)" },
    ],
    gallery: [
      { src: "/branding/campus-night.jpg", caption: "Hackathon evening on campus (Sample)" },
      { src: "/assets/club-bytecraft.jpg", caption: "ByteCraft community spotlight (Sample)" },
    ],
    socials: {
      email: "bytecraft@estin.dz",
      instagram: "https://instagram.com",
      github: "https://github.com",
    },
  },
  nexus: {
    slug: "nexus",
    name: "Nexus",
    accentColor: "#3DAA6B",
    // SAMPLE: replace with real info
    tagline: "Cybersecurity, Capture The Flag competitions, and defensive engineering.",
    about:
      "SAMPLE: Nexus brings together ESTIN students interested in ethical hacking, CTF challenges, Linux administration, and network security.",
    mission:
      "SAMPLE: Train practical cybersecurity engineers through hands-on labs, writeups, and team CTFs.",
    famousEvents: ["Nexus CyberCTF Finals", "Linux Hardening Lab", "OSINT Night"],
    team: [
      { name: "Meriem Khelifi", role: "Club President (Sample)" },
      { name: "Adel Mansour", role: "CTF Captain (Sample)" },
      { name: "Nassim Taleb", role: "Infrastructure Lead (Sample)" },
    ],
    gallery: [
      { src: "/assets/club-nexus.jpg", caption: "Nexus security club mark (Sample)" },
      { src: "/branding/campus-night.jpg", caption: "CTF finals venue at night (Sample)" },
    ],
    socials: {
      email: "nexus@estin.dz",
      instagram: "https://instagram.com",
      github: "https://github.com",
    },
  },
  soai: {
    slug: "soai",
    name: "SOAI",
    accentColor: "#4B6FD6",
    // SAMPLE: replace with real info
    tagline: "School of AI Béjaïa — applied machine learning, data science, and datathons.",
    about:
      "SAMPLE: SOAI at ESTIN explores machine learning, computer vision, and NLP through paper reading groups and competitive datathons.",
    mission:
      "SAMPLE: Make AI research and practical data engineering accessible across every promotion.",
    famousEvents: ["Béjaïa AI Datathon", "PyTorch Study Jam", "Vision & NLP Showcase"],
    team: [
      { name: "Riadh Mansouri", role: "Chapter Lead (Sample)" },
      { name: "Salma Guerfi", role: "ML Mentor (Sample)" },
      { name: "Hichem Zaidi", role: "Datathon Coordinator (Sample)" },
    ],
    gallery: [
      { src: "/assets/club-soai.jpg", caption: "SOAI Béjaïa identity (Sample)" },
      { src: "/branding/campus-night.jpg", caption: "Datathon hall preparation (Sample)" },
    ],
    socials: {
      email: "soai@estin.dz",
      instagram: "https://instagram.com",
      github: "https://github.com",
    },
  },
  ldc: {
    slug: "ldc",
    name: "LDC",
    accentColor: "#D9A21B",
    // SAMPLE: replace with real info
    tagline: "Leadership, public speaking, and memorable cultural trips across Algeria.",
    about:
      "SAMPLE: Leadership & Development Club (LDC) organizes communication bootcamps, career panels, and guided cultural trips.",
    mission:
      "SAMPLE: Grow confident communicators, empathetic leaders, and a connected campus community.",
    famousEvents: ["Cap Carbon Cultural Trip", "Public Speaking Bootcamp", "Alumni Career Day"],
    team: [
      { name: "Lina Benali", role: "Club President (Sample)" },
      { name: "Mourad Slimani", role: "Logistics Lead (Sample)" },
      { name: "Yasmine Ouali", role: "Partnerships (Sample)" },
    ],
    gallery: [
      { src: "/assets/club-ldc.jpg", caption: "LDC campus showcase (Sample)" },
      { src: "/branding/campus-night.jpg", caption: "Evening gathering at ESTIN (Sample)" },
    ],
    socials: {
      email: "ldc@estin.dz",
      instagram: "https://instagram.com",
    },
  },
  origo: {
    slug: "origo",
    name: "ORIGO",
    accentColor: "#E0702F",
    // SAMPLE: replace with real info
    tagline: "Outdoor hikes, mountain trails across Kabylie, and student wellbeing.",
    about:
      "SAMPLE: ORIGO connects students with nature through guided mountain hikes, sunrise trails, and eco-conscious campus activities.",
    mission:
      "SAMPLE: Balance demanding engineering coursework with outdoor adventure and lasting friendships.",
    famousEvents: ["Tikjda Mountain Hike", "Gouraya Sunrise Trail", "Eco-Campus Clean Up"],
    team: [
      { name: "Sami Ait-Ali", role: "Club President (Sample)" },
      { name: "Nabil Cherif", role: "Trail Safety Lead (Sample)" },
      { name: "Rania Belaid", role: "Community Manager (Sample)" },
    ],
    gallery: [
      { src: "/assets/club-origo.png", caption: "ORIGO trail emblem (Sample)" },
      { src: "/branding/campus-night.jpg", caption: "Early departure gathering (Sample)" },
    ],
    socials: {
      email: "origo@estin.dz",
      instagram: "https://instagram.com",
    },
  },
};

export function getClubContent(slug) {
  return CLUB_CONTENT[slug?.toLowerCase()] || null;
}
