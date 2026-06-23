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
  current: "Software Engineer II at Zendev Studios Pvt Ltd",
  availableForWork: true,
  resumeUrl: "/deepak-kumar-resume.pdf",

  /** Two short paragraphs for the hero. Plain-spoken, specific, no fluff. */
  intro: [
    "I'm Deepak Kumar Khatri, a Pakistan-based software engineer and COMSATS University Islamabad CS graduate who builds full-stack products and the AI systems behind them. Over the last couple of years I've shipped SaaS platforms used by tens of thousands of people, from real-time trading terminals to enterprise ERPs, owning them end to end from architecture to deployment.",
    "I'm equally at home on both sides of the stack: React and Next.js up front, Node, FastAPI and Spring on the back, and increasingly the LLM layer in between. Off the clock I'm usually reading, new tooling, systems internals, and a steady diet of AI research papers, which is most of what this notebook is about.",
  ],

  skills: [
    {
      group: "Frontend",
      items: [
        "React",
        "Next.js",
        "TypeScript",
        "Vue",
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
      company: "Zendev Studios Pvt Ltd",
      employmentType: "Full-time",
      period: "Jan 2025 - Present",
      duration: "1 yr 6 mos",
      roles: [
        {
          role: "Software Engineer II",
          period: "Apr 2026 - Present",
          duration: "3 mos",
          bullets: [
            "Leading the design and development of scalable systems for prop firm platforms and CRM products, adapting to increasing user load and evolving business needs.",
            "Making architecture decisions, from structuring backend services and databases to keeping frontend systems maintainable as they grow.",
            "Working closely with junior engineers on a daily basis, reviewing code, guiding implementations, and helping them improve how they think about problems.",
            "Collaborating with product and business teams to turn ideas into practical features, often shaping the technical approach early on.",
            "Continuously improving existing systems by refactoring key areas, reducing technical debt, and making the codebase easier to work with.",
            "Designing and maintaining APIs and data flows for high-traffic applications with 500k+ monthly users, with focus on performance and reliability.",
            "Contributing to systems actively generating over $1M annually, keeping them stable and scalable.",
            "Setting development standards and pushing for cleaner, more consistent code across the team.",
            "Handling production issues as they come up, debugging and resolving problems without slowing down the business.",
          ],
        },
        {
          role: "Software Engineer I",
          period: "Jan 2025 - Apr 2026",
          duration: "1 yr 4 mos",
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
      company: "enfusionize\u2122 | AI Launch and Revenue Systems",
      employmentType: "Contract",
      period: "Jan 2025 - Jan 2026",
      duration: "1 yr 1 mo",
      location: "PO Box 502, San Diego, CA 92029, US / Remote",
      roles: [
        {
          role: "Artificial Intelligence Engineer",
          period: "Jan 2025 - Jan 2026",
          duration: "1 yr 1 mo",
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

  education: {
    degree: "BS Computer Science",
    school: "COMSATS University Islamabad",
    period: "2021 - 2025",
  },
} as const;
