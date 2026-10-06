/**
 * Logos for the "What I work with" badges.
 *
 * They are served from this site at /tech-icons/<file>.svg, never hotlinked:
 * a browser loading an image from a third-party CDN hands that CDN the
 * reader's IP address, which needs consent under German and EU law. The
 * route in app/tech-icons fetches each upstream file once, at build time,
 * and the deployed site serves the stored copy.
 */

type TechIcon = {
  /** File name under /tech-icons, without ".svg". */
  file?: string;
  /** Where the build fetches the SVG from. */
  upstream?: string;
  /** Shown when there is no logo, or it fails to load. */
  fallback: string;
};

const simpleIcon = (slug: string, color: string) =>
  `https://cdn.simpleicons.org/${slug}/${color}`;

const icons: Record<string, TechIcon> = {
  React: { file: "react", upstream: simpleIcon("react", "61DAFB"), fallback: "R" },
  "Next.js": { file: "nextdotjs", upstream: simpleIcon("nextdotjs", "111111"), fallback: "N" },
  TypeScript: { file: "typescript", upstream: simpleIcon("typescript", "3178C6"), fallback: "TS" },
  "Redux Toolkit": { file: "redux", upstream: simpleIcon("redux", "764ABC"), fallback: "RT" },
  "Tailwind CSS": { file: "tailwindcss", upstream: simpleIcon("tailwindcss", "06B6D4"), fallback: "TW" },
  "Node.js": { file: "nodedotjs", upstream: simpleIcon("nodedotjs", "5FA04E"), fallback: "JS" },
  Express: { file: "express", upstream: simpleIcon("express", "111111"), fallback: "EX" },
  FastAPI: { file: "fastapi", upstream: simpleIcon("fastapi", "009688"), fallback: "FA" },
  "Java / Spring Boot": { file: "springboot", upstream: simpleIcon("springboot", "6DB33F"), fallback: "SB" },
  "REST APIs": { fallback: "API" },
  PostgreSQL: { file: "postgresql", upstream: simpleIcon("postgresql", "4169E1"), fallback: "PG" },
  MongoDB: { file: "mongodb", upstream: simpleIcon("mongodb", "47A248"), fallback: "DB" },
  MySQL: { file: "mysql", upstream: simpleIcon("mysql", "4479A1"), fallback: "SQL" },
  Redis: { file: "redis", upstream: simpleIcon("redis", "FF4438"), fallback: "R" },
  Prisma: { file: "prisma", upstream: simpleIcon("prisma", "2D3748"), fallback: "P" },
  "GPT-4": {
    file: "openai",
    // Public domain (Wikimedia Commons). The older OpenAI_Logo.svg was removed.
    upstream:
      "https://upload.wikimedia.org/wikipedia/commons/6/66/OpenAI_logo_2025_%28symbol%29.svg",
    fallback: "AI",
  },
  Claude: { file: "anthropic", upstream: simpleIcon("anthropic", "191919"), fallback: "C" },
  Gemini: { file: "googlegemini", upstream: simpleIcon("googlegemini", "8E75B2"), fallback: "G" },
  LangChain: { file: "langchain", upstream: simpleIcon("langchain", "1C3C3C"), fallback: "LC" },
  RAG: { fallback: "RAG" },
  "Fine-tuning": { fallback: "FT" },
  AWS: {
    file: "aws",
    upstream:
      "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/amazonwebservices/amazonwebservices-original-wordmark.svg",
    fallback: "AWS",
  },
  Docker: { file: "docker", upstream: simpleIcon("docker", "2496ED"), fallback: "D" },
  Nginx: { file: "nginx", upstream: simpleIcon("nginx", "009639"), fallback: "NX" },
  "GitHub Actions": { file: "githubactions", upstream: simpleIcon("githubactions", "2088FF"), fallback: "GA" },
  "CI/CD": { fallback: "CI" },
};

function initials(name: string) {
  return name
    .split(/[\s./+-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

/** The badge's logo URL on this site and its text fallback. */
export function techIcon(name: string): { src?: string; fallback: string } {
  const icon = icons[name];
  return {
    src: icon?.file && icon.upstream ? `/tech-icons/${icon.file}.svg` : undefined,
    fallback: icon?.fallback ?? initials(name),
  };
}

/** Every file the build has to fetch, as "<file>.svg" → upstream URL. */
export function techIconFiles(): Record<string, string> {
  return Object.fromEntries(
    Object.values(icons)
      .filter((icon) => icon.file && icon.upstream)
      .map((icon) => [`${icon.file}.svg`, icon.upstream as string])
  );
}
