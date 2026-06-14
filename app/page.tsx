import Link from "next/link";
import Image from "next/image";
import { getAllPosts } from "@/lib/posts";
import { getAllCourses } from "@/lib/courses";
import { site } from "@/lib/site";
import { profile } from "@/lib/profile";
import { PostList } from "@/components/post-list";

export default function HomePage() {
  const posts = getAllPosts();
  const latest = posts.slice(0, 4);
  const courses = getAllCourses();

  return (
    <div className="mx-auto max-w-5xl px-5 sm:px-6">
      {/* Hero */}
      <section className="grid items-center gap-10 border-b border-line py-12 sm:py-16 lg:grid-cols-[1.55fr_1fr] lg:gap-14 lg:py-20">
        <div className="order-1 mx-auto w-full max-w-[240px] sm:max-w-[260px] lg:order-2 lg:max-w-none">
          <div className="portrait aspect-[4/5] rounded-2xl">
            <Image
              src="/deepak-kumar.jpg"
              alt={`Portrait of ${site.name}`}
              fill
              priority
              sizes="(min-width: 1024px) 360px, 260px"
            />
          </div>
        </div>

        <div className="order-2 lg:order-1">
          {profile.availableForWork && (
            <p className="label mb-6 inline-flex items-center gap-2.5">
              <span
                aria-hidden
                className="h-2 w-2 rounded-full bg-accent ring-4 ring-accent/15"
              />
              Available for select work
            </p>
          )}

          <h1 className="font-display text-[2.7rem] font-medium leading-[1.02] tracking-tight sm:text-[3.5rem]">
            {site.name}
          </h1>
          <p className="label mt-3 text-[0.78rem]">
            {profile.role} · {profile.focus}
          </p>

          <div className="mt-6 space-y-4 font-serif text-lg leading-relaxed text-muted">
            {profile.intro.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-3">
            <Link
              href="#work"
              className="group inline-flex items-center gap-2 font-display text-lg text-ink"
            >
              <span className="border-b border-accent pb-0.5">See my work</span>
              <span
                aria-hidden
                className="text-accent transition-transform duration-200 group-hover:translate-y-0.5"
              >
                ↓
              </span>
            </Link>
            <a
              href={`https://github.com/${site.author.github}`}
              className="link text-muted"
              rel="noopener noreferrer"
            >
              GitHub
            </a>
            <a href={profile.resumeUrl} className="link text-muted">
              Resume
            </a>
            <a href={`mailto:${site.author.email}`} className="link text-muted">
              Email
            </a>
          </div>
        </div>
      </section>

      {/* Stack */}
      <section className="border-b border-line py-12 sm:py-16">
        <h2 className="label mb-8">What I work with</h2>
        <dl className="grid gap-x-10 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
          {profile.skills.map((group) => (
            <div key={group.group}>
              <dt className="mb-3 font-display text-lg text-ink">
                {group.group}
              </dt>
              <dd className="flex flex-wrap gap-2">
                {group.items.map((item) => (
                  <span
                    key={item}
                    className="rounded-full border border-line px-3 py-1 text-sm text-muted"
                  >
                    {item}
                  </span>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Selected work */}
      <section id="work" className="scroll-mt-20 border-b border-line py-12 sm:py-16">
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="label">Selected work</h2>
          <span className="label text-faint">{profile.current}</span>
        </div>
        <ul className="border-t border-line">
          {profile.projects.map((project) => {
            const body = (
              <div className="space-y-2.5 py-7">
                <div className="flex items-baseline gap-2.5">
                  <h3 className="font-display text-xl font-medium text-ink transition-colors group-hover:text-accent">
                    {project.name}
                  </h3>
                  <span className="label text-faint">{project.kind}</span>
                  {project.url && (
                    <span
                      aria-hidden
                      className="text-accent opacity-0 transition-opacity group-hover:opacity-100"
                    >
                      ↗
                    </span>
                  )}
                </div>
                <p className="max-w-2xl leading-relaxed text-muted">
                  {project.description}
                </p>
                <p className="label pt-1 text-faint">
                  {project.stack.join("  ·  ")}
                </p>
              </div>
            );
            return (
              <li key={project.name} className="border-b border-line">
                {project.url ? (
                  <a
                    href={project.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group block"
                  >
                    {body}
                  </a>
                ) : (
                  <div className="group">{body}</div>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {/* Experience */}
      <section className="border-b border-line py-12 sm:py-16">
        <h2 className="label mb-8">Experience</h2>
        <div className="space-y-8">
          {profile.experience.map((job) => (
            <div
              key={job.company}
              className="grid gap-x-8 gap-y-1.5 sm:grid-cols-[10rem_1fr]"
            >
              <p className="label pt-1 text-faint">{job.period}</p>
              <div>
                <h3 className="font-display text-lg text-ink">
                  {job.role},{" "}
                  <span className="text-muted">{job.company}</span>
                </h3>
                <p className="mt-1.5 max-w-2xl leading-relaxed text-muted">
                  {job.summary}
                </p>
              </div>
            </div>
          ))}
          <div className="grid gap-x-8 gap-y-1.5 sm:grid-cols-[10rem_1fr]">
            <p className="label pt-1 text-faint">{profile.education.period}</p>
            <div>
              <h3 className="font-display text-lg text-ink">
                {profile.education.degree}
              </h3>
              <p className="mt-1.5 text-muted">{profile.education.school}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Courses */}
      {courses.length > 0 && (
        <section className="border-b border-line py-12 sm:py-16">
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="label">Free courses</h2>
            <Link
              href="/learn"
              className="label transition-colors hover:text-ink"
            >
              All courses →
            </Link>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            {courses.slice(0, 2).map((course) => (
              <Link
                key={course.slug}
                href={`/learn/${course.slug}`}
                className="group flex flex-col rounded-2xl border border-line p-6 transition-colors hover:border-line-strong"
              >
                <h3 className="font-display text-xl font-medium leading-snug text-ink transition-colors group-hover:text-accent">
                  {course.title}
                </h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">
                  {course.description}
                </p>
                <p className="label mt-5 text-faint">
                  {course.lessonCount} lessons · {course.totalReadingTime} min
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Latest writing */}
      <section className="py-12 sm:py-16">
        <div className="mb-1 flex items-baseline justify-between">
          <h2 className="label">Latest writing</h2>
          {posts.length > latest.length && (
            <Link
              href="/writing"
              className="label transition-colors hover:text-ink"
            >
              All writing →
            </Link>
          )}
        </div>
        {latest.length > 0 ? (
          <PostList posts={latest} />
        ) : (
          <p className="border-t border-line py-10 text-muted">
            The first essays are being written. Check back soon.
          </p>
        )}
      </section>
    </div>
  );
}
