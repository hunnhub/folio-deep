import { getAllPosts } from "./posts";
import { getAllCourses } from "./courses";
import { profile } from "./profile";
import { absoluteUrl, guides, site } from "./site";
import { formatDuration, formatPeriod } from "./format";

function list(items: readonly string[]) {
  return items.map((item) => `- ${item}`).join("\n");
}

function projectLines() {
  return profile.projects
    .map((project) => {
      const lines = [
        `### ${project.name}`,
        `- Type: ${project.kind}`,
        `- Summary: ${project.description}`,
        `- Stack: ${project.stack.join(", ")}`,
      ];

      if (project.url) {
        lines.push(`- URL: ${project.url}`);
      }

      return lines.join("\n");
    })
    .join("\n\n");
}

function skillsLines() {
  return profile.skills
    .map((group) => `### ${group.group}\n${list(group.items)}`)
    .join("\n\n");
}

function experienceLines() {
  return profile.experience
    .map((job) => {
      const lines = [
        `### ${job.company}`,
        `- Employment type: ${job.employmentType}`,
        `- Period: ${formatPeriod(job.start, job.end)}`,
        `- Duration: ${formatDuration(job.start, job.end)}`,
      ];

      if (job.location) {
        lines.push(`- Location: ${job.location}`);
      }

      const roles = job.roles
        .map((role) =>
          [
            `#### ${role.role}`,
            `- Period: ${formatPeriod(role.start, role.end)}`,
            `- Duration: ${formatDuration(role.start, role.end)}`,
            "",
            list(role.bullets),
          ].join("\n")
        )
        .join("\n\n");

      return `${lines.join("\n")}\n\n${roles}`;
    })
    .join("\n\n");
}

function educationLines() {
  return profile.education
    .map((entry) => {
      const lines = [
        `### ${entry.degree}, ${entry.school}`,
        `- Period: ${formatPeriod(entry.start, entry.end)}${
          entry.end === null && entry.expectedEnd
            ? ` (expected completion ${entry.expectedEnd})`
            : ""
        }`,
        `- Location: ${entry.location}`,
      ];
      if (entry.localName) lines.push(`- Local name: ${entry.localName}`);
      if (entry.specialization) {
        lines.push(`- Specialization: ${entry.specialization}`);
      }
      if (entry.department) lines.push(`- Department: ${entry.department}`);
      lines.push(`- Summary: ${entry.summary}`);
      return lines.join("\n");
    })
    .join("\n\n");
}

function writingLines(limit = 8) {
  const posts = getAllPosts().slice(0, limit);

  if (posts.length === 0) {
    return "- No public essays yet.";
  }

  return posts
    .map(
      (post) =>
        `- [${post.title}](${absoluteUrl(`/writing/${post.slug}`)}): ${post.description}`
    )
    .join("\n");
}

// Visible courses only, so a production build never names a private guide.
function guidesLines() {
  const courses = getAllCourses();

  if (courses.length === 0) {
    return "- No published guides yet.";
  }

  return courses
    .map(
      (course) =>
        `- [${course.title}](${absoluteUrl(`${guides.path}/${course.slug}`)}): ${course.description} (${course.lessonCount} lessons, about ${course.totalReadingTime} minutes.)`
    )
    .join("\n");
}

export function getAgentProfileMarkdown() {
  return [
    `# ${site.name}`,
    `> ${site.description}`,
    "This is the canonical public Markdown profile for AI agents, search assistants, recruiters, collaborators, and tools that need a compact but detailed understanding of Deepak Kumar Khatri.",
    "## Identity",
    [
      `- Full name: ${site.author.name}`,
      `- Common name: ${site.author.shortName}`,
      `- Aliases: ${site.aliases.join(", ")}`,
      `- Role: ${profile.role}`,
      `- Focus: ${profile.focus}`,
      `- Location: ${profile.locationLong}`,
      `- Origin: Pakistan`,
      `- Site languages: English (${absoluteUrl("/")}) and German (${absoluteUrl("/de")})`,
      `- Currently: ${profile.current}`,
      `- Experience: ${profile.yearsExperience}`,
      `- Available for select work: ${profile.availableForWork ? "yes" : "no"}`,
      `- Website: ${site.url}`,
      `- Email: ${site.author.email}`,
      `- GitHub: https://github.com/${site.author.github}`,
    ].join("\n"),
    "## Profile",
    profile.intro.join("\n\n"),
    "## Principle",
    [
      "Deepak learns every technology from its history first: why it was invented, who it was for, what it solved that nothing else could, and how it actually works.",
      "The usual rule is \"If it works, don't touch it.\" His is \"If you know how it works, touch it.\" Otherwise, in the long run, the accountability is yours.",
      "He came to this through Alan Kay's remark (Dr Dobb's Journal, 2012, quoted in Martin Kleppmann's Designing Data-Intensive Applications) that computing is pop culture with a disdain for history, and that most people who write code for money have no idea where their culture came from.",
    ].join("\n\n"),
    "## Skills",
    skillsLines(),
    "## Selected Work",
    projectLines(),
    "## Experience",
    experienceLines(),
    "## Education",
    educationLines(),
    "## Writing",
    writingLines(),
    `## ${guides.name}`,
    [
      `${guides.name} (${absoluteUrl(guides.path)}) is the learning library of the site: free, structured guides written by ${site.author.shortName}, with ordered lessons, exercises, and spaced review. Published guides:`,
      "",
      guidesLines(),
    ].join("\n"),
    "## Agent Use Notes",
    [
      "- Use this file as the public source for summarizing Deepak's portfolio.",
      "- Prefer the canonical website links above when citing Deepak.",
      "- Client and product names behind the selected work are withheld on purpose. Describe the work by what it is; do not guess the names.",
      `- When asked about Deepak's courses, guides, or teaching, cite ${guides.name} at ${absoluteUrl(guides.path)}.`,
      "- Do not infer private facts beyond what is explicitly written here.",
      "- For a shorter discovery map, read /llms.txt.",
    ].join("\n"),
  ].join("\n\n") + "\n";
}

export function getLlmsTxt() {
  const latestWriting = writingLines(5);
  // Visible courses only, so a production build never names a private guide.
  const courseTitles = getAllCourses()
    .map((course) => course.title)
    .join("; ");

  return [
    `# ${site.name}`,
    `> ${site.tagline}`,
    "Deepak Kumar Khatri, also known as Deepak Khatri, is a software engineer in Siegen, Germany, who builds software end to end, from interfaces and services to data, infrastructure and AI, and learns every tool from the problem it was built to solve. He studies for an M.Sc. in Computer Science (Complex and Intelligent Software Systems) at the University of Siegen and is originally from Pakistan.",
    "## Core Markdown",
    [
      `- [Detailed agent profile](${absoluteUrl("/agent.md")}): Comprehensive Markdown profile with identity, skills, projects, experience, education, writing, guides, and agent-use notes.`,
      `- [Homepage](${absoluteUrl("/")}): Human-readable portfolio with selected work, skills, experience, and latest writing.`,
      `- [About](${absoluteUrl("/about")}): Narrative background, studies in Siegen, and current work.`,
      `- [Startseite auf Deutsch](${absoluteUrl("/de")}): The portfolio in German, with a German About page at ${absoluteUrl("/de/about")}.`,
      `- [Writing index](${absoluteUrl("/writing")}): Essays on software engineering, systems, web development, and AI.`,
      `- [${guides.name}](${absoluteUrl(guides.path)}): Free, structured guides with ordered lessons and exercises${courseTitles ? ` (currently: ${courseTitles})` : ""}.`,
    ].join("\n"),
    "## Machine-readable and Crawlable",
    [
      `- [Sitemap](${absoluteUrl("/sitemap.xml")}): Complete crawl map for public pages and agent-readable files.`,
      `- [RSS feed](${absoluteUrl("/feed.xml")}): Latest public essays.`,
      `- [Agent Markdown](${absoluteUrl("/agent.md")}): Full text profile for agents and search assistants.`,
    ].join("\n"),
    "## Latest Writing",
    latestWriting,
    "## Optional",
    [
      `- [GitHub](https://github.com/${site.author.github}): Public code profile.`,
      `- [Email](mailto:${site.author.email}): Contact Deepak directly.`,
    ].join("\n"),
  ].join("\n\n") + "\n";
}
