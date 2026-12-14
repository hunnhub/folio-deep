/**
 * Portfolio data, drawn from Deepak's CV. Kept separate from `site` (which is
 * pure identity/SEO) so the home and about pages can stay data-driven and the
 * facts live in exactly one place.
 *
 * This file is the English original and the source of truth for everything
 * that is not prose: dates, stacks, links, order. The German text lives in
 * `profile.de.ts`, keyed to the entries here, and `getProfile` in
 * `lib/i18n/profile.ts` merges the two. A new entry with no German text yet
 * simply shows its English text on the German pages.
 */

import type { CvDate } from "./format";

export type ProjectFact = {
  /** Short and set large: a number, or a word or two. */
  value: string;
  label: string;
};

export type Project = {
  /** Stable key for the German text and the project's visual. */
  id: string;
  /** What the work is, not who it was for: client and product names stay
   *  private, so this is a plain description, never a brand. */
  name: string;
  kind: string;
  description: string;
  stack: string[];
  url: string | null;
  /** Two headline facts for the case panel, drawn from the description. */
  facts?: ProjectFact[];
};

export type Role = {
  role: string;
  start: CvDate;
  /** `null` while the role is running. */
  end: CvDate | null;
  bullets: string[];
  /** Indexes into `bullets` shown before "Show all"; the rest stay folded. */
  featured?: number[];
};

export type Job = {
  company: string;
  employmentType: string;
  start: CvDate;
  end: CvDate | null;
  location?: string;
  roles: Role[];
};

export type Education = {
  /** Stable key that the German text is matched against. */
  id: string;
  degree: string;
  school: string;
  /** The school's own name when it differs, e.g. "Universität Siegen". */
  localName?: string;
  location: string;
  /** ISO 3166-1 alpha-2, used for flags and structured data. */
  countryCode: string;
  start: CvDate;
  end: CvDate | null;
  /** Shown while the degree is running, e.g. "2028". */
  expectedEnd?: string;
  specialization?: string;
  department?: string;
  summary: string;
  /** Topics the programme centres on, shown as quiet chips. */
  focus?: string[];
  url?: string;
};

export type Profile = {
  role: string;
  focus: string;
  /** City and country, the short form used in running text. */
  location: string;
  /** City, state, and country, for places with room for it. */
  locationLong: string;
  city: string;
  region: string;
  countryCode: string;
  yearsExperience: string;
  /** What Deepak is doing now, one line (agent profile, structured data). */
  current: string;
  availableForWork: boolean;
  intro: string[];
  skills: { group: string; items: string[] }[];
  projects: Project[];
  experience: Job[];
  education: Education[];
};

export const profile: Profile = {
  role: "Software Engineer",
  focus: "Software systems, end to end",
  location: "Siegen, Germany",
  locationLong: "Siegen, North Rhine-Westphalia, Germany",
  city: "Siegen",
  region: "North Rhine-Westphalia",
  countryCode: "DE",
  yearsExperience: "2+ years",
  current:
    "M.Sc. Computer Science student (Complex and Intelligent Software Systems) at the University of Siegen",
  availableForWork: true,

  /** Two short paragraphs for the hero. Plain-spoken, specific, no fluff. */
  intro: [
    "I'm Deepak Kumar Khatri, a software engineer in Siegen, Germany. I design and build software end to end, and I'm taking that further with an M.Sc. in Computer Science at the University of Siegen, specializing in Complex and Intelligent Software Systems. Over the last couple of years I've shipped platforms used by tens of thousands of people, from real-time trading to enterprise operations and AI products, owning each one from architecture to deployment.",
    "I'm not tied to a stack. I've shipped with React and Next.js, Node, FastAPI and Spring, SQL and NoSQL databases, and large language models, and I'll learn whatever the next problem needs, because I learn every tool from the problem it was built to solve. Off the clock I'm usually reading: systems internals, the history behind the tools I use, and a steady diet of research papers, which is most of what this notebook is about.",
  ],

  skills: [
    {
      group: "Frontend",
      items: [
        "React",
        "Next.js",
        "TypeScript",
        "Redux Toolkit",
        "Tailwind CSS",
      ],
    },
    {
      group: "Backend",
      items: ["Node.js", "Express", "FastAPI", "Java / Spring Boot", "REST APIs"],
    },
    {
      group: "Data",
      items: ["PostgreSQL", "MongoDB", "MySQL", "Redis", "Prisma"],
    },
    {
      group: "AI & LLMs",
      items: ["GPT-4", "Claude", "Gemini", "LangChain", "RAG", "Fine-tuning"],
    },
    {
      group: "Cloud & DevOps",
      items: ["AWS", "Docker", "Nginx", "GitHub Actions", "CI/CD"],
    },
  ],

  projects: [
    {
      id: "trading",
      name: "Trading terminal",
      kind: "Fintech / crypto prop trading",
      description:
        "Built a trading terminal from scratch: real-time candlestick charts, order books and execution panels on TradingView, fed by live Bybit WebSocket data across 500+ assets. It serves funded traders worldwide with up to $200K in simulated capital.",
      stack: ["Next.js", "MERN", "Redis", "TradingView", "WebSockets", "AWS"],
      url: null,
      facts: [
        { value: "500+", label: "assets streamed live over WebSockets" },
        { value: "$200K", label: "simulated capital per trader, at most" },
      ],
    },
    {
      id: "erp",
      name: "Enterprise ERP",
      kind: "Enterprise / operations",
      description:
        "A full ERP and CRM built from the ground up: HR, payroll, procurement with approval workflows, and document management, with an AI suggestion engine for smart alerts, anomaly detection and report generation.",
      stack: ["Next.js", "PostgreSQL", "MongoDB", "Redis", "Docker", "OpenAI"],
      url: null,
      facts: [
        { value: "ERP+CRM", label: "built from the ground up" },
        { value: "AI", label: "alerts, anomaly detection and reports" },
      ],
    },
    {
      id: "commerce",
      name: "Commerce platform",
      kind: "Commerce / AI",
      description:
        "Microservices automating POS, e-commerce, inventory and payments for 10,000+ concurrent users, with a fine-tuned Llama 30B and a RAG pipeline for support automation and company-specific knowledge querying.",
      stack: ["Next.js", "Spring Boot", "LangChain", "Pinecone", "OpenAI", "AWS"],
      url: null,
      facts: [
        { value: "10K+", label: "concurrent users" },
        { value: "30B", label: "parameter Llama, fine-tuned" },
      ],
    },
  ],

  experience: [
    {
      company: "Zendev Studios Pvt Ltd",
      employmentType: "Full-time",
      start: "2025-01",
      end: "2026-09",
      roles: [
        {
          role: "Software Engineer II",
          start: "2026-04",
          end: "2026-09",
          featured: [0, 5, 2],
          bullets: [
            "Led the design and development of scalable systems for prop firm platforms and CRM products, adapting to increasing user load and evolving business needs.",
            "Made architecture decisions, from structuring backend services and databases to keeping frontend systems maintainable as they grew.",
            "Worked closely with junior engineers every day, reviewing code, guiding implementations, and helping them improve how they think about problems.",
            "Collaborated with product and business teams to turn ideas into practical features, often shaping the technical approach early on.",
            "Continuously improved existing systems by refactoring key areas, reducing technical debt, and making the codebase easier to work with.",
            "Designed and maintained APIs and data flows for high-traffic applications with 500k+ monthly users, with a focus on performance and reliability.",
            "Contributed to systems generating over $1M annually, keeping them stable and scalable.",
            "Set development standards and pushed for cleaner, more consistent code across the team.",
            "Handled production issues as they came up, debugging and resolving problems without slowing down the business.",
          ],
        },
        {
          role: "Software Engineer I",
          start: "2025-01",
          end: "2026-04",
          featured: [1, 3, 5],
          bullets: [
            "Worked across the full MERN stack and Next.js, building and maintaining prop firm platforms and internal CRM systems used in daily operations.",
            "Took ownership of frontend development for multiple products, building interfaces from scratch and stepping into existing codebases to clean things up and improve performance.",
            "Contributed to systems handling 500k+ users per month, focusing on stability, responsiveness, and smooth user experience under load.",
            "Played a key role in developing platforms that generated over $1M in revenue within a year.",
            "Collaborated closely with designers, backend engineers, and stakeholders to turn rough ideas into working products.",
            "Improved performance bottlenecks across frontend and backend, reducing load times and making apps feel faster and more reliable.",
            "Built reusable components and structured code in a way that made future development easier for the team.",
            "Worked on real business problems, including user flows, dashboards, and operational tools that teams actually depend on.",
          ],
        },
      ],
    },
    {
      company: "enfusionize™ | AI Launch and Revenue Systems",
      employmentType: "Contract",
      start: "2025-01",
      end: "2026-01",
      location: "PO Box 502, San Diego, CA 92029, US / Remote",
      roles: [
        {
          role: "Artificial Intelligence Engineer",
          start: "2025-01",
          end: "2026-01",
          featured: [0, 1, 2],
          bullets: [
            "Led R&D and production implementation of Post Gen, a GenAI SaaS tool leveraging Anthropic Claude for text generation and Stable Diffusion 3.5 Ultra for social media post image generation.",
            "Built a prompt-chaining pipeline for multimodal content creation across text and image, supporting user-configurable tone, themes, and hashtags.",
            "Developed automatic brand-aligned visual generation pipelines using color and logo analysis with OpenCV and PIL.",
            "Designed and evaluated AI agent experiments using prompt engineering and Retrieval-Augmented Generation (RAG) to improve output accuracy and relevance.",
          ],
        },
      ],
    },
  ],

  /** Newest first. */
  education: [
    {
      id: "siegen-msc",
      degree: "M.Sc. Computer Science",
      school: "University of Siegen",
      localName: "Universität Siegen",
      location: "Siegen, Germany",
      countryCode: "DE",
      start: "2026-10",
      end: null,
      expectedEnd: "2028",
      specialization: "Complex and Intelligent Software Systems (CISS)",
      department: "Department of Electrical Engineering and Computer Science",
      summary:
        "An English-taught master's built around two questions: how large software systems are designed, assured and kept healthy as they evolve, and how machine learning is engineered into them. It is the formal side of the work I already ship, studied a level deeper.",
      focus: [
        "Software engineering",
        "Machine learning",
        "Software quality",
        "Maintenance and evolution",
      ],
      url: "https://www.uni-siegen.de/",
    },
    {
      id: "comsats-bs",
      degree: "BS Computer Science",
      school: "COMSATS University Islamabad",
      location: "Islamabad, Pakistan",
      countryCode: "PK",
      start: "2021",
      end: "2025",
      summary:
        "Computer Science foundation from COMSATS University Islamabad, with the portfolio work focused on full-stack systems, AI products, and production engineering.",
    },
  ],
};
