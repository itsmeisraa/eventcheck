// SAMPLE: replace with real info before final public release.
// All club text, bureau members, and social links live here so they are easy to edit in one place.
// Events and reservation counts ALWAYS come from the live FastAPI backend.

export const CLUB_CONTENT = {
  bytecraft: {
    slug: "bytecraft",
    name: "ByteCraft",
    accentColor: "#6366F1",
    // SAMPLE: replace with real info
    tagline: "Build, ship, and learn software engineering together at ESTIN.",
    about:
      "SAMPLE: ByteCraft is ESTIN's software engineering and web development club. Students collaborate on hackathons, open-source tools, and peer-led workshops.",
    mission:
      "SAMPLE: Empower every ESTIN student to go from classroom theory to shipping real-world software.",
    team: [
      { name: "Yanis Boudiaf", role: "Club President (Sample)" },
      { name: "Amel Kaci", role: "Technical Lead (Sample)" },
      { name: "Sofiane Merabet", role: "Events Coordinator (Sample)" },
    ],
    gallery: [
      { src: "/clubs/bytecraft/1.jpg", caption: "Winter Hackathon Demo Day (Sample)" },
      { src: "/clubs/bytecraft/2.jpg", caption: "React & FastAPI Workshop (Sample)" },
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
    accentColor: "#10B981",
    // SAMPLE: replace with real info
    tagline: "Cybersecurity, CTF challenges, and defensive engineering at ESTIN.",
    about:
      "SAMPLE: Nexus brings together students passionate about ethical hacking, Capture The Flag (CTF) competitions, and network security.",
    mission:
      "SAMPLE: Train the next generation of Algerian cybersecurity engineers through hands-on labs and CTFs.",
    team: [
      { name: "Meriem Khelifi", role: "Club President (Sample)" },
      { name: "Adel Mansour", role: "CTF Captain (Sample)" },
      { name: "Nassim Taleb", role: "Infrastructure Lead (Sample)" },
    ],
    gallery: [
      { src: "/clubs/nexus/1.jpg", caption: "CyberCTF Finals Night (Sample)" },
      { src: "/clubs/nexus/2.jpg", caption: "Linux & Network Hardening Lab (Sample)" },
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
    accentColor: "#F59E0B",
    // SAMPLE: replace with real info
    tagline: "School of AI Béjaïa — applied machine learning, data science & datathons.",
    about:
      "SAMPLE: SOAI at ESTIN explores machine learning, computer vision, and NLP through study groups and competitive datathons.",
    mission:
      "SAMPLE: Make AI research and practical data engineering accessible to every student on campus.",
    team: [
      { name: "Riadh Mansouri", role: "Chapter Lead (Sample)" },
      { name: "Salma Guerfi", role: "ML Mentor (Sample)" },
      { name: "Hichem Zaidi", role: "Datathon Coordinator (Sample)" },
    ],
    gallery: [
      { src: "/clubs/soai/1.jpg", caption: "Béjaïa AI Datathon (Sample)" },
      { src: "/clubs/soai/2.jpg", caption: "PyTorch Study Jam (Sample)" },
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
    accentColor: "#EC4899",
    // SAMPLE: replace with real info
    tagline: "Leadership, soft skills, and memorable student trips across Algeria.",
    about:
      "SAMPLE: Leadership & Development Club (LDC) organizes public speaking bootcamps, career panels, and cultural campus trips.",
    mission:
      "SAMPLE: Help ESTIN engineers grow as communicators, leaders, and active community members.",
    team: [
      { name: "Lina Benali", role: "Club President (Sample)" },
      { name: "Mourad Slimani", role: "Logistics Lead (Sample)" },
      { name: "Yasmine Ouali", role: "Partnerships (Sample)" },
    ],
    gallery: [
      { src: "/clubs/ldc/1.jpg", caption: "Cap Carbon Cultural Trip (Sample)" },
      { src: "/clubs/ldc/2.jpg", caption: "Public Speaking Bootcamp (Sample)" },
    ],
    socials: {
      email: "ldc@estin.dz",
      instagram: "https://instagram.com",
    },
  },
  origo: {
    slug: "origo",
    name: "ORIGO",
    accentColor: "#0EA5E9",
    // SAMPLE: replace with real info
    tagline: "Outdoor hikes, mountain trails, and student wellbeing.",
    about:
      "SAMPLE: ORIGO connects ESTIN students with nature through guided mountain hikes, outdoor excursions, and eco-friendly campus initiatives.",
    mission:
      "SAMPLE: Balance intense engineering studies with outdoor adventure and strong friendships.",
    team: [
      { name: "Sami Ait-Ali", role: "Club President (Sample)" },
      { name: "Nabil Cherif", role: "Trail Safety Lead (Sample)" },
      { name: "Rania Belaid", role: "Community Manager (Sample)" },
    ],
    gallery: [
      { src: "/clubs/origo/1.jpg", caption: "Tikjda Mountain Hike (Sample)" },
      { src: "/clubs/origo/2.jpg", caption: "Gouraya Sunrise Trail (Sample)" },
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
