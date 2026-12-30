export const contact = {
  whatsapp: { label: "+92 340 4746647", href: "https://wa.me/923404746647" },
  email: "aliaawan056@gmail.com",
  github: "https://github.com/ali-awan-7359",
  linkedin: "https://www.linkedin.com/in/muhammedaliawann",
  profiles: [
    ["LinkedIn", "https://www.linkedin.com/in/muhammedaliawann"],
    ["X", "https://x.com/MuhammaAli_7359"],
    ["YouTube", "https://youtube.com/@aliaawaan"],
    ["Instagram", "https://instagram.com/ali__awan__"],
  ] as [string, string][],
};

export type Entry = {
  place: string;
  role: string;
  dates: string;
  /** Decimal years, used to place the bar. No end means it is ongoing. */
  start: number;
  end?: number;
  points: string[];
};

export const experience: Entry[] = [
  {
    place: "Vereon Nexus",
    role: "Associate software engineer, hybrid",
    dates: "Dec 2025 to Jul 2026",
    start: 2025.92,
    end: 2026.58,
    points: [
      "I built full-stack enterprise applications for a UK client in TypeScript, Next.js and Kotlin.",
      "I connected REST and SOAP APIs, including Xero, to automate financial workflows.",
      "I put search and analytics on Elasticsearch, and sped up the backend with better queries, caching and API tuning.",
      "I wrote Python tools that clean data and process Excel files.",
    ],
  },
  {
    place: "Horizon Tech Services",
    role: "Software engineer",
    dates: "Mar to Aug 2025",
    start: 2025.17,
    end: 2025.67,
    points: [
      "I built AI-powered web apps with React, Node.js and REST APIs.",
      "I integrated machine learning models and LLM-based systems for automation and analytics.",
      "I made the dashboards, and the services behind them, for real-time data.",
    ],
  },
  {
    place: "NESL-IT",
    role: "Project coordinator",
    dates: "Nov 2024 to Feb 2025",
    start: 2024.83,
    end: 2025.17,
    points: [
      "I coordinated software teams and delivered IT projects on deadline.",
      "I was the link between stakeholders and the technical teams, and built the dashboards that tracked progress.",
    ],
  },
  {
    place: "Global Success Point",
    role: "MERN stack developer, remote",
    dates: "Jul 2023 to Jun 2024",
    start: 2023.5,
    end: 2024.5,
    points: [
      "I developed full-stack apps with MongoDB, Express, React and Node.js.",
      "I built reusable React components and managed state with Redux.",
    ],
  },
  {
    place: "TEDxCUI",
    role: "Head of corporate team",
    dates: "Jan to Jun 2023",
    start: 2023,
    end: 2023.5,
    points: ["I found the sponsors, negotiated the agreements and looked after the corporate partnerships that funded the event."],
  },
  {
    place: "COMSATS University Islamabad",
    role: "BS Computer Science",
    dates: "Feb 2021 to Jan 2025",
    start: 2021.08,
    end: 2025.08,
    points: ["My final year project was an AI-based dyslexia detection system, using webcam eye tracking and machine learning classification."],
  },
  {
    place: "Kennedy-Lugar YES Program",
    role: "Exchange student, USA",
    dates: "Sep 2017 to Jul 2018",
    start: 2017.67,
    end: 2018.58,
    points: ["I spent a school year in the United States, presented Pakistani culture to more than 500 people and volunteered for 89 hours."],
  },
];

export const cvFile = "/Muhammad-Ali-Awan-CV.pdf";

export type Skill = { name: string; used?: string[] };

const vereon = "Vereon Nexus";
const horizon = "Horizon Tech Services";
const gsp = "Global Success Point";
const eyes = "my dyslexia project";
const gaze = "Gaze";
const pawns = "the 4 Pawn Puzzle";
const trails = "Karakoram Trails";
const walk = "Steps";
const opens = "Chess Openings";

export const skills: { group: string; items: Skill[] }[] = [
  {
    group: "Languages",
    items: [
      { name: "TypeScript", used: [vereon, gaze, opens, trails, pawns] },
      { name: "JavaScript", used: [gsp] },
      { name: "Python", used: [vereon, eyes] },
      { name: "Kotlin", used: [vereon, walk] },
      { name: "Dart", used: [walk] },
      { name: "Java" },
      { name: "C++" },
    ],
  },
  {
    group: "Front end",
    items: [
      { name: "React", used: [horizon, gsp, gaze, opens, trails, pawns] },
      { name: "Next.js", used: [vereon, gaze, trails, pawns] },
      { name: "Redux", used: [gsp] },
      { name: "Tailwind", used: [trails, pawns] },
      { name: "Flutter", used: [walk] },
    ],
  },
  {
    group: "Back end",
    items: [
      { name: "Node.js", used: [horizon, gsp] },
      { name: "Express", used: [gsp] },
      { name: "REST APIs", used: [vereon, horizon] },
      { name: "SOAP APIs", used: [vereon] },
    ],
  },
  {
    group: "Data",
    items: [
      { name: "Elasticsearch", used: [vereon] },
      { name: "MongoDB", used: [gsp] },
      { name: "PostgreSQL", used: [gaze] },
      { name: "SQL", used: [walk] },
      { name: "MySQL" },
    ],
  },
  {
    group: "AI",
    items: [
      { name: "LLM integration", used: [horizon] },
      { name: "Machine learning", used: [horizon, eyes, gaze] },
      { name: "OpenAI API" },
      { name: "Prompt engineering" },
    ],
  },
  {
    group: "Process",
    items: [
      { name: "Playwright", used: [gaze] },
      { name: "CI/CD", used: [vereon, gaze, walk] },
      { name: "Agile", used: [vereon] },
      { name: "Git", used: [vereon, gsp] },
      { name: "Jira" },
      { name: "Postman" },
    ],
  },
];
