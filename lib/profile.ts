/**
 * Portfolio data, drawn from Deepak's CV. Kept separate from `site` (which is
 * pure identity/SEO) so the home and about pages can stay data-driven and the
 * facts live in exactly one place.
 */

export const profile = {
  role: "Software Engineer",
  focus: "Full-Stack & AI Systems",
  location: "Karachi, Pakistan",
  yearsExperience: "2+ years",
  /** Shown as the small "currently" line and in the availability pill. */
  current: "Software Engineer II at Zendev Studios",
  availableForWork: true,
  resumeUrl: "/deepak-kumar-resume.pdf",

  /** Two short paragraphs for the hero. Plain-spoken, specific, no fluff. */
  intro: [
    "I’m a software engineer in Karachi who builds full-stack products and the AI systems behind them. Over the last couple of years I’ve shipped SaaS platforms used by tens of thousands of people, from real-time trading terminals to enterprise ERPs, owning them end to end from architecture to deployment.",
    "I’m equally at home on both sides of the stack: React and Next.js up front, Node, FastAPI and Spring on the back, and increasingly the LLM layer in between. Off the clock I’m usually reading, new tooling, systems internals, and a steady diet of AI research papers, which is most of what this notebook is about.",
  ],

  skills: [
    {
      group: "Frontend",
      items: ["React", "Next.js", "TypeScript", "Vue", "Redux Toolkit", "Tailwind CSS"],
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
      name: "CoinProp",
      kind: "Crypto prop-trading platform",
      description:
        "Built the CPX trading terminal from scratch, real-time candlestick charts, order books and execution panels on TradingView, fed by live Bybit WebSocket data across 500+ assets. Serves funded traders globally with up to $200K in simulated capital.",
      stack: ["Next.js", "MERN", "Redis", "TradingView", "WebSockets", "AWS"],
      url: "https://coinprop.io",
    },
    {
      name: "Desert Tigers ERP",
      kind: "Enterprise ERP & operations platform",
      description:
        "A full ERP/CRM built from the ground up: HR, payroll, procurement with approval workflows, and document management, with an AI suggestion engine for smart alerts, anomaly detection and report generation.",
      stack: ["Next.js", "PostgreSQL", "MongoDB", "Redis", "Docker", "OpenAI"],
      url: null,
    },
    {
      name: "BizzHub",
      kind: "AI-driven SaaS business platform",
      description:
        "Microservices automating POS, e-commerce, inventory and payments for 10,000+ concurrent users, with a fine-tuned Llama 30B and a RAG pipeline for support automation and company-specific knowledge querying.",
      stack: ["Next.js", "Spring Boot", "LangChain", "Pinecone", "OpenAI", "AWS"],
      url: null,
    },
  ],

  experience: [
    {
      role: "Software Engineer II",
      company: "Zendev Studios",
      period: "May 2024 – Present",
      summary:
        "Architect and ship AI-powered SaaS serving ~40,000 daily active users at 99.9% uptime; integrate GPT-4, Claude and Gemini into production workflows, and run AWS + Docker delivery pipelines.",
    },
    {
      role: "AI Engineer (Contract)",
      company: "Enfusionize AI",
      period: "Jan 2025 – Jan 2026",
      summary:
        "Led a team of five building an enterprise AI CRM for US clients; designed RAG pipelines on LangChain + OpenAI and fine-tuned GPT-4 and Llama models for sentiment analysis and recommendations.",
    },
  ],

  education: {
    degree: "BS Computer Science",
    school: "COMSATS University Islamabad",
    period: "2021 – 2025",
  },
} as const;
