// Club text, team members, galleries, and social links live here.
// Content (names, descriptions, mottos, teams, contacts) follows clubs.pdf,
// the authoritative source for club information.
// Events, reservation counts, and budgets ALWAYS come from the API layer.

export const CLUB_CONTENT = {
  bytecraft: {
    slug: "bytecraft",
    name: "Bytecraft",
    accentColor: "#2BA5C9",
    tagline: "Where there's a byte, we craft it.",
    about:
      "Bytecraft is the first scientific club at ESTIN Bejaia, bringing together students passionate about technology, science, and innovation. The club provides a space for students to develop their technical skills, explore new technologies, share knowledge, and turn creative ideas into real projects.",
    mission:
      "Organize technical workshops and training sessions. Host scientific events, conferences, and competitions. Work on innovative projects and practical applications. Encourage teamwork, creativity, and knowledge sharing. Help students develop their skills and discover new areas in technology.",
    famousEvents: ["ByteCraft Winter Hackathon", "Web & API Bootcamp", "Open-Source Weekend"],
    team: [
      { name: "Elmouatez Billah LEDJASSA", role: "President" },
      { name: "Sadjed LOUAHOUAH", role: "Vice President" },
      { name: "ines benferhat", role: "Secretary" },
    ],
    gallery: [
      {
        src: "/assets/clubs/bytecraft/photo_5_2026-12-25_12-34-16.jpg",
        caption: "Bytecraft members at a student exhibition",
      },
      {
        src: "/assets/clubs/bytecraft/photo_4_2026-12-25_12-34-16.jpg",
        caption: "Bytecraft panel at Next-Gen Entrepreneurs",
      },
      {
        src: "/assets/clubs/bytecraft/photo_6_2026-12-25_12-34-16.jpg",
        caption: "Bytecraft Welcome Day invitation",
        fit: "contain",
      },
      {
        src: "/assets/clubs/bytecraft/photo_2_2026-12-25_12-34-16.jpg",
        caption: "Next-Gen Entrepreneurs at ESTIN, Amizour",
        fit: "contain",
      },
    ],
    socials: {
      email: "bytecraft@estin.dz",
      instagram: "https://instagram.com",
      github: "https://github.com",
    },
  },
  nexus: {
    slug: "nexus",
    name: "NEXUS",
    accentColor: "#3DAA6B",
    tagline: "Connecting Minds, Securing Data.",
    about:
      "NEXUS is the cybersecurity club at ESTIN Bejaia, dedicated to building a community of students passionate about cybersecurity, digital protection, and technology. It offers students opportunities to expand their knowledge, develop practical skills, receive mentorship, and challenge themselves in the constantly evolving world of cybersecurity.",
    mission:
      "The ultimate destination for knowledge, mentorship, and exciting challenges in cybersecurity. Organize cybersecurity workshops and training sessions. Introduce students to ethical hacking and digital security. Host exciting cybersecurity challenges and competitions. Provide mentorship and knowledge-sharing opportunities. Encourage collaboration and hands-on learning.",
    famousEvents: ["Nexus CyberCTF Finals", "Linux Hardening Lab", "OSINT Night"],
    team: [
      { name: "belala ramy", role: "President" },
      { name: "boucharbat ahmed", role: "Design Manager" },
      { name: "adjroud med mouaib", role: "Design Manager" },
      { name: "sahali maria", role: "Multimedia Manager" },
    ],
    gallery: [
      {
        src: "/assets/clubs/nexus/photo_16_2026-12-25_12-34-16.jpg",
        caption: "Nexus cybersecurity training session",
      },
      {
        src: "/assets/clubs/nexus/photo_19_2026-12-25_12-34-16.jpg",
        caption: "Welcome Day presentation",
      },
      {
        src: "/assets/clubs/nexus/photo_17_2026-12-25_12-34-16.jpg",
        caption: "NEXTRACE CTF event agenda",
        fit: "contain",
      },
      {
        src: "/assets/clubs/nexus/photo_18_2026-12-25_12-34-16.jpg",
        caption: "NEXLABS workshops",
        fit: "contain",
      },
    ],
    socials: {
      email: "nexus@estin.dz",
      instagram: "https://instagram.com",
      github: "https://github.com",
    },
  },
  soai: {
    slug: "soai",
    name: "SOAI Bejaia",
    accentColor: "#4B6FD6",
    tagline: "Think Deeper, Do Better.",
    about:
      "SOAI Bejaia is a student club based at ESTIN, created by students passionate about Artificial Intelligence and Data Science. It brings together curious minds who want to explore the world of AI, develop technical skills, and discover how intelligent technologies can shape the future. Through learning, collaboration, and practical experiences, the club encourages students to go beyond theory and turn knowledge into innovation.",
    mission:
      "Organize AI and Data Science workshops. Introduce students to Machine Learning and Deep Learning. Explore real-world applications of Artificial Intelligence. Work on practical projects and innovative ideas. Encourage knowledge sharing, collaboration, and continuous learning.",
    famousEvents: ["Béjaïa AI Datathon", "PyTorch Study Jam", "Vision & NLP Showcase"],
    team: [
      { name: "ismail tayeb abderahim", role: "President" },
      { name: "menter abdelbasset yahia", role: "Vice President" },
      { name: "bouznad mohamed mourad", role: "Multimedia" },
      { name: "bougloula mohamed esseddik", role: "Multimedia" },
    ],
    gallery: [
      {
        src: "/assets/clubs/soai/photo_27_2026-12-25_12-34-16.jpg",
        caption: "SOAI students at the Think Deeper, Do Better booth",
      },
      {
        src: "/assets/clubs/soai/photo_26_2026-12-25_12-34-16.jpg",
        caption: "SOAI students working on a project",
      },
      {
        src: "/assets/clubs/soai/photo_25_2026-12-25_12-34-16.jpg",
        caption: "SOAI Datathon announcement",
        fit: "contain",
      },
      {
        src: "/assets/clubs/soai/photo_24_2026-12-25_12-34-16.jpg",
        caption: "From the Basics to Your Own ML Project — workshop roadmap",
        fit: "contain",
      },
    ],
    socials: {
      email: "schoolofai@estin.dz",
      instagram: "https://instagram.com",
      github: "https://github.com",
    },
  },
  ldc: {
    slug: "ldc",
    name: "LDC",
    accentColor: "#D9A21B",
    tagline: "Explore | Learn | Connect.",
    about:
      "LDC (Leisure & Discovery Club) is a student club at ESTIN that focuses on making university life more than just studying. It creates a space where students can enjoy new experiences, discover their interests, build friendships, and create unforgettable memories.",
    mission:
      "Human First, Student Second. Organize cultural, social, and recreational events. Host games, competitions, and interactive activities. Create opportunities for students to explore new interests. Bring students together through shared experiences. Capture and celebrate memorable moments of university life.",
    famousEvents: ["Cap Carbon Cultural Trip", "Public Speaking Bootcamp", "Alumni Career Day"],
    team: [
      { name: "sofiane lamraoui", role: "President" },
      { name: "mohamed benkerri", role: "Design Manager" },
      { name: "chiheb israa", role: "Multimedia Manager" },
    ],
    gallery: [
      { src: "/assets/clubs/LDC/photo_10_2026-12-25_12-34-16.jpg", caption: "LDC group hike" },
      {
        src: "/assets/clubs/LDC/photo_9_2026-12-25_12-34-16.jpg",
        caption: "LDC members playing guitar",
      },
      {
        src: "/assets/clubs/LDC/photo_11_2026-12-25_12-34-16.jpg",
        caption: "LDC students at a campus gathering",
      },
      {
        src: "/assets/clubs/LDC/photo_7_2026-12-25_12-34-16.jpg",
        caption: "LDC Welcome Day poster",
        fit: "contain",
      },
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
    tagline: "ORIGO, here we go!",
    about:
      "ORIGO is a community-driven club at ESTIN Bejaia dedicated to environmental sustainability and social impact. It aims to inspire students to become active contributors to a better, greener, and more responsible society. Through collective initiatives and meaningful projects, ORIGO encourages environmental awareness, community engagement, and positive change.",
    mission:
      "Organize environmental awareness campaigns. Promote sustainable habits and eco-friendly practices. Lead community initiatives and volunteering activities. Organize clean-up campaigns and environmental projects. Encourage students to take action and make a positive social impact.",
    famousEvents: ["Tikjda Mountain Hike", "Gouraya Sunrise Trail", "Eco-Campus Clean Up"],
    team: [
      { name: "mounia chelouah", role: "President" },
      { name: "Lina hedjaz", role: "Activities Manager" },
    ],
    gallery: [
      {
        src: "/assets/clubs/origo/photo_14_2026-12-25_12-34-16.jpg",
        caption: "ORIGO beach clean-up",
      },
      {
        src: "/assets/clubs/origo/photo_12_2026-12-25_12-34-16.jpg",
        caption: "ORIGO coastal clean-up campaign",
      },
      { src: "/assets/clubs/origo/photo_15_2026-12-25_12-34-16.jpg", caption: "ORIGO at ecoHack" },
      {
        src: "/assets/clubs/origo/photo_13_2026-12-25_12-34-16.jpg",
        caption: "ORIGO outdoor activity in the mountains",
      },
    ],
    socials: {
      email: "origo@estin.dz",
      instagram: "https://instagram.com",
    },
  },
  rasa: {
    slug: "rasa",
    name: "RASA",
    accentColor: "#E0702F",
    tagline: "Feel the Emotions, Live the Expression.",
    about:
      "RASA is a cultural and artistic club at ESTIN Bejaia that celebrates creativity, self-expression, and human connection. It brings together students with different passions and talents, offering them a space to explore their interests, express themselves, and experience university life beyond academics.",
    mission:
      "Organize music and artistic activities. Promote literature, reading, and creative expression. Host chess games and competitions. Organize charity initiatives and social activities. Create opportunities for students to showcase their talents and connect through art and culture. Fields: Music | Art | Chess | Literature | Charity | Activities.",
    famousEvents: ["RASA Speaking Club", "Cultural Night", "RASA Chess Cup"],
    team: [
      { name: "kernou abdellah", role: "President" },
      { name: "slimani sabrina", role: "Secretary" },
      { name: "houcine thiziri", role: "Multimedia" },
      { name: "zaidi yanis", role: "Multimedia" },
    ],
    gallery: [
      {
        src: "/assets/clubs/rasa/photo_22_2026-12-25_12-34-16.jpg",
        caption: "RASA Welcome Day",
      },
      {
        src: "/assets/clubs/rasa/photo_21_2026-12-25_12-34-16.jpg",
        caption: "RASA Welcome Day moments",
      },
      {
        src: "/assets/clubs/rasa/photo_20_2026-12-25_12-34-16.jpg",
        caption: "RASA at Sila group photo",
        fit: "contain",
      },
      {
        src: "/assets/clubs/rasa/photo_23_2026-12-25_12-34-16.jpg",
        caption: "RASA chess event poster",
        fit: "contain",
      },
    ],
    socials: {
      email: "rasa@estin.dz",
      website: "rasa.estin.dz",
      instagram: "https://instagram.com",
    },
  },
};

export function getClubContent(slug) {
  return CLUB_CONTENT[slug?.toLowerCase()] || null;
}
