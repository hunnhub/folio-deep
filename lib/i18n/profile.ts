import { profile, type Profile } from "../profile";
import { profileDe, type ProfileTranslation } from "../profile.de";
import type { Locale } from "./config";

const translations: Partial<Record<Locale, ProfileTranslation>> = {
  de: profileDe,
};

/**
 * The portfolio in one language: the English structure from `profile.ts`
 * with any translated prose laid over it. Untranslated fields keep their
 * English text, so a new entry never leaves a hole on the German pages.
 */
export function getProfile(locale: Locale): Profile {
  const t = translations[locale];
  if (!t) return profile;

  return {
    ...profile,
    role: t.role ?? profile.role,
    focus: t.focus ?? profile.focus,
    location: t.location ?? profile.location,
    locationLong: t.locationLong ?? profile.locationLong,
    region: t.region ?? profile.region,
    yearsExperience: t.yearsExperience ?? profile.yearsExperience,
    current: t.current ?? profile.current,
    intro: t.intro ?? profile.intro,
    skills: profile.skills.map((group) => ({
      ...group,
      group: t.skillGroups?.[group.group] ?? group.group,
    })),
    projects: profile.projects.map((project) => {
      const text = t.projects?.[project.id];
      return {
        ...project,
        name: text?.name ?? project.name,
        kind: text?.kind ?? project.kind,
        description: text?.description ?? project.description,
        // Values (numbers, names) are shared; only the labels are translated.
        facts: project.facts?.map((fact, index) => ({
          ...fact,
          label: text?.facts?.[index] ?? fact.label,
        })),
      };
    }),
    experience: profile.experience.map((job) => {
      const jobText = t.experience?.[job.company];
      return {
        ...job,
        employmentType: jobText?.employmentType ?? job.employmentType,
        location: jobText?.location ?? job.location,
        roles: job.roles.map((role) => ({
          ...role,
          ...jobText?.roles?.[role.role],
        })),
      };
    }),
    education: profile.education.map((entry) => ({
      ...entry,
      ...t.education?.[entry.id],
    })),
  };
}
