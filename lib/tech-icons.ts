/**
 * Logos for the "What I work with" badges.
 *
 * The SVGs live in public/tech-icons and are served from this site, never
 * hotlinked: a browser loading an image from a third-party CDN hands that CDN
 * the reader's IP address, which needs consent under German and EU law. They
 * are committed rather than fetched during the build, because the Simple Icons
 * CDN refuses requests from Vercel's build servers.
 *
 * Sources, to add or refresh one:
 * - Simple Icons (CC0): https://cdn.simpleicons.org/<slug>/<hex colour>
 * - openai.svg: Wikimedia Commons, "OpenAI_logo_2025_(symbol).svg" (public domain)
 * - aws.svg: devicon (MIT), icons/amazonwebservices/amazonwebservices-original-wordmark.svg
 */

type TechIcon = {
  /** File name under public/tech-icons, without ".svg". */
  file?: string;
  /** Shown when there is no logo, or it fails to load. */
  fallback: string;
};

const icons: Record<string, TechIcon> = {
  React: { file: "react", fallback: "R" },
  "Next.js": { file: "nextdotjs", fallback: "N" },
  TypeScript: { file: "typescript", fallback: "TS" },
  "Redux Toolkit": { file: "redux", fallback: "RT" },
  "Tailwind CSS": { file: "tailwindcss", fallback: "TW" },
  "Node.js": { file: "nodedotjs", fallback: "JS" },
  Express: { file: "express", fallback: "EX" },
  FastAPI: { file: "fastapi", fallback: "FA" },
  "Java / Spring Boot": { file: "springboot", fallback: "SB" },
  "REST APIs": { fallback: "API" },
  PostgreSQL: { file: "postgresql", fallback: "PG" },
  MongoDB: { file: "mongodb", fallback: "DB" },
  MySQL: { file: "mysql", fallback: "SQL" },
  Redis: { file: "redis", fallback: "R" },
  Prisma: { file: "prisma", fallback: "P" },
  "GPT-4": { file: "openai", fallback: "AI" },
  Claude: { file: "anthropic", fallback: "C" },
  Gemini: { file: "googlegemini", fallback: "G" },
  LangChain: { file: "langchain", fallback: "LC" },
  RAG: { fallback: "RAG" },
  "Fine-tuning": { fallback: "FT" },
  AWS: { file: "aws", fallback: "AWS" },
  Docker: { file: "docker", fallback: "D" },
  Nginx: { file: "nginx", fallback: "NX" },
  "GitHub Actions": { file: "githubactions", fallback: "GA" },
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
    src: icon?.file ? `/tech-icons/${icon.file}.svg` : undefined,
    fallback: icon?.fallback ?? initials(name),
  };
}
