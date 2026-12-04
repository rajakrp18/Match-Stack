import { CandidateProfile, StructuredResume } from "@/types/matchstack";

export const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://127.0.0.1:8001/api/v1";
export const HEALTH_URL = process.env.NEXT_PUBLIC_HEALTH_URL || "http://127.0.0.1:8001/";

export const SAMPLE_RESUME = `ALEXANDER MORGAN
Software Engineer | Full-Stack & AI | Next.js | TypeScript | Node.js | Python | FastAPI | PostgreSQL
alex.morgan.dev@example.com | +1-555-014-8920 | Bengaluru, India
Portfolio: https://alexmorgan.example.dev | GitHub: https://github.com/alexmorgan-dev | LinkedIn: https://linkedin.com/in/alexmorgan-dev

PROFESSIONAL SUMMARY
Software Engineer with hands-on experience building full-stack web applications, asynchronous REST APIs, and applied AI pipelines using TypeScript, Next.js, Node.js, Python, FastAPI, and PostgreSQL. Focused on clean modular architecture, low-latency API design, and shipping scalable products.

WORK EXPERIENCE
Software Engineer (Full-Stack & Applied AI) — CloudSphere Systems (2023 - Present)
• Architected async REST microservices using FastAPI and PostgreSQL, reducing p95 API response times by 42% across high-concurrency requests.
• Containerized end-to-end full-stack environments with Docker and GitHub Actions CI/CD, eliminating environment drift and accelerating deployment cycle times by 65%.
• Developed responsive client dashboards using Next.js 14 (App Router), TypeScript, and Tailwind CSS with sub-second page transitions.

PROJECTS
MatchStack ATS & Job Engine | Python, FastAPI, Next.js, TypeScript, PostgreSQL
• Engineered a deterministic PDF/DOCX stream parser and ATS layout auditor detecting multi-column scrambling and hyperlink annotations.
• Built an automated skill-matching and keyword gap scoring engine supporting single-column PDF and DOCX resume export.

TECHNICAL SKILLS
Languages: Python, TypeScript, JavaScript, SQL, HTML5, CSS3
Frameworks & Libraries: FastAPI, Node.js, Express, Next.js, React, Tailwind CSS
Databases & Cloud: PostgreSQL, Redis, Docker, Git, REST APIs, Linux

EDUCATION
B.Tech / B.S. in Computer Science — National Institute of Technology (2023)`;

export const SAMPLE_JD = `We are looking for a Software Engineer (Backend / Full-Stack) to join our core product engineering team.

Key Requirements:
- Hands-on experience developing web applications and async REST APIs with Python, FastAPI, TypeScript, or Next.js.
- Solid understanding of relational database schema design and query optimization using PostgreSQL.
- Experience with caching (Redis), unit/integration testing (pytest), and containerization with Docker.
- Familiarity with vector search, embeddings, or LLM / RAG pipelines is a strong plus.
- Proven track record of improving latency, automated CI/CD pipelines, and shipping reliable code.`;

export const DEFAULT_CANDIDATE_PROFILE: CandidateProfile = {
  fullName: "",
  role: "",
  email: "",
  phone: "",
  linkedin: "",
  github: "",
  portfolio: "",
  location: "",
  noticePeriod: "",
  workAuth: "",
  primarySkills: [],
};

export const EMPTY_STRUCTURED_RESUME: StructuredResume = {
  header: {
    full_name: "",
    headline: "",
    email: "",
    phone: "",
    location: "",
    linkedin: "",
    github: "",
    portfolio: "",
  },
  summary: "",
  skills: [],
  experience: [],
  projects: [],
  education: [],
  certifications: [],
};

export const LOCATION_SUGGESTIONS = [
  { label: "India", country: "in", sub: "All India" },
  { label: "Bengaluru, Karnataka, India", country: "in", sub: "Tech Hub" },
  { label: "Hyderabad, Telangana, India", country: "in", sub: "Tech Hub" },
  { label: "Pune, Maharashtra, India", country: "in", sub: "Tech Hub" },
  { label: "Noida, Uttar Pradesh, India", country: "in", sub: "Delhi NCR" },
  { label: "Gurgaon, Haryana, India", country: "in", sub: "Delhi NCR" },
  { label: "Mumbai, Maharashtra, India", country: "in", sub: "Metro" },
  { label: "Chennai, Tamil Nadu, India", country: "in", sub: "Tech Hub" },
  { label: "Remote", country: "all", sub: "Worldwide / Work from Home" },
  { label: "United States", country: "us", sub: "Nationwide & Remote" },
  { label: "San Francisco, CA, USA", country: "us", sub: "Bay Area" },
  { label: "London, United Kingdom", country: "uk", sub: "UK" },
  { label: "Berlin, Germany", country: "de", sub: "EU" },
  { label: "Toronto, Canada", country: "ca", sub: "Canada" },
];
