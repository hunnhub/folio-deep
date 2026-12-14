import { site } from "../site";
import {
  searchStringsEn,
  type SearchStrings,
} from "@/components/search/search-strings";
import type { Locale } from "./config";

/**
 * Interface strings for the portfolio chrome and pages, one object per
 * language. Long-form prose with inline links (the About page, the hero's
 * "also known as" line) is written per language in the views instead, where
 * the markup can carry it; facts come from the profile.
 *
 * German uses the formal register where it has to address the reader, and
 * avoids addressing them where it can.
 */

const en = {
  meta: {
    title: "Software Engineer in Siegen, Germany",
    tagline: site.tagline as string,
    description: site.description as string,
    aboutDescription:
      "About Deepak Kumar Khatri, also known as Deepak Khatri: a software engineer in Siegen, Germany, M.Sc. Computer Science student at the University of Siegen, and COMSATS University Islamabad CS graduate.",
    aboutOgDescription:
      "About Deepak Kumar Khatri, software engineer in Siegen, Germany, studying at the University of Siegen.",
    writingDescription:
      "Every essay by Deepak Kumar Khatri on software engineering, systems, AI, and the craft of building things that last.",
    writingOgDescription: "Every essay by Deepak Kumar Khatri, newest first.",
  },
  nav: {
    home: "Home",
    learn: "Learn",
    writing: "Writing",
    about: "About",
    primary: "Primary",
    menu: "Menu",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    close: "Close",
    connect: "Connect",
    homeLink: "home",
    work: "Work",
    guides: "Guides",
    contact: "Contact",
  },
  theme: {
    toDark: "Switch to dark theme",
    toLight: "Switch to light theme",
    toggle: "Toggle theme",
  },
  language: {
    group: "Language",
    switchTo: "Read in English",
  },
  search: searchStringsEn,
  footer: {
    available: "Available for select work",
    pitch: "Got a hard problem that needs understanding before it needs code?",
    cta: "Start a conversation",
    copy: "Copy address",
    copied: "Copied",
    based: "Based in",
    basedRest: "Write to me about the problem, not the stack.",
    explore: "Explore",
    connect: "Connect",
    email: "Email",
    agentMarkdown: "Agent Markdown",
    rights: "All rights reserved.",
    legal: "Legal",
    imprint: "Imprint",
    privacy: "Privacy",
    privacySettings: "Privacy settings",
    colophon: "Next.js, Markdown, and a stubborn preference for fast pages.",
  },
  home: {
    portrait: "Portrait of",
    available: "Available for select work",
    ledeStart: "Still building.",
    ledeEnd: "Just thinking a lot more before writing the first line.",
    where: "Software engineer in Siegen, Germany. Available for select work.",
    seeWork: "See the work",
    emailMe: "Email me",
    readAs: "Read as",
    human: "Human",
    agent: "Agent",
    readAsHint:
      "Switch between the page people see and the facts an AI agent reads",
    agentNote: "Same facts, the way an AI agent reads them.",
    agentFile: "Open agent.md",
    /** The sky in the hero is computed; `{time}` is the time in Siegen. */
    skyStill: "The stars above are the real sky over Siegen.",
    skyNight:
      "The Big Dipper above is where it stands over Siegen right now, at {time}.",
    skyDay:
      "It is {time} in Siegen, so you would not see it, but the Big Dipper is standing exactly there.",
    statement:
      "I take on the whole problem, from the first question to production.",
    /** One sentence; the parts between ** are the figures. */
    numbers:
      "So far that has meant platforms with **500K+ monthly users**, products I helped build that brought in **$1M+ in a year**, a microservices platform with **10K+ concurrent users**, and a trading terminal with **500+ assets** streaming live.",
    ruleOldLabel: "The usual rule",
    ruleOld: ["If it works,", "don’t touch it."],
    /** Set when the usual rule is quoted in another language. */
    ruleOldLang: "",
    ruleNewLabel: "Mine",
    ruleNew: ["If you know", "how it works,", "touch it."],
    ruleCoda: "Otherwise, in the long run, the accountability is yours.",
    quote:
      "Computing is pop culture. […] Pop culture holds a disdain for history. Pop culture is all about identity and feeling like you’re participating. […] I think the same is true of most people who write code for money. They have no idea where [their culture came from].",
    quoteAuthor: "Alan Kay",
    quoteSource: "Interview with Dr Dobb’s Journal, 2012",
    quoteVia: "Quoted in Martin Kleppmann’s Designing Data-Intensive Applications",
    historyTitle: "I agree, so I start with the history.",
    historyLead: "Before I build with anything new, I find out four things:",
    historyQuestions: [
      "Why was it invented?",
      "Who was it for?",
      "What did it solve that nothing else could?",
      "How does it actually work?",
    ],
    historyEnd:
      "That is why I remember things clearly, understand them deeply, and do better work with them. It is also why a new tool never worries me: every tool is someone’s answer to an older problem.",
    /** The tools are listed between these two. */
    toolsLead: "So far I have shipped with",
    toolsEnd: "The next problem may need something else, and then I will learn that.",
    workTitle: "Three systems I built",
    workLead:
      "Client names stay private, so each one is described by what it does. The screens are working sketches of the real thing, running on made-up data.",
    visit: "Visit site",
    privateWork: "Ask me about this one",
    builtWith: "Built with",
    pathTitle: "From production back to university",
    experience: "Experience",
    education: "Education",
    now: "Now",
    showAll: "Show all",
    showLess: "Show fewer",
    specialization: "Specialization",
    expected: "Expected",
    guidesTitle: "Free guides, one subject at a time",
    guidesLead:
      "Deepak Guides is the library I write on the side: plain language, lessons in order, exercises, and reviews that come back when you are about to forget.",
    allGuides: "All guides",
    writingTitle: "Long notes on systems, the web and AI",
    allWriting: "All writing",
    inEnglish: "",
    empty: "The first essays are being written. Check back soon.",
  },
  writing: {
    title: "Writing",
    intro:
      "newest first. Long-form notes on systems, the web stack, AI, and the craft of building software that lasts. Meant to be read, not skimmed.",
    inEnglish: "",
    empty: "The first essays are being written. Check back soon.",
    allWriting: "All writing",
    onSubject: "on this subject.",
    taggedTitle: "Writing tagged",
    taggedDescription: "Essays by Deepak Kumar Khatri tagged",
  },
  post: {
    back: "Writing",
    by: "By",
    minRead: "min read",
    updated: "Updated",
    inEnglish: "",
    thanks: "Thanks for reading. Written by",
    thanksMore: "If this was useful, you can find more in the",
    archive: "archive",
    reachMe: "or reach me by",
    email: "email",
    more: "More essays",
    newer: "Newer",
    older: "Older",
    onThisPage: "On this page",
    contents: "Table of contents",
  },
  guides: {
    lessons: "lessons",
    lesson: "lesson",
    sections: "sections",
    min: "min",
    open: "Open guide",
    private: "Private",
  },
  notFound: {
    code: "Error 404",
    title: "This page wandered off the path.",
    body: "The link may be broken, or the page may have been moved. Nothing here is lost for long. Try the writing, or head back to the start.",
    home: "Back home",
    writing: "Browse the writing",
  },
};

export type Dictionary = Omit<typeof en, "search"> & { search: SearchStrings };

const de: Dictionary = {
  meta: {
    title: "Softwareentwickler in Siegen",
    tagline:
      "Software Engineer in Siegen. Ich entwickle Full-Stack-Produkte und KI-Systeme.",
    description:
      "Deepak Kumar Khatri (Deepak Khatri) ist Softwareentwickler in Siegen, NRW, mit Fokus auf Full-Stack-Web und KI-Systeme. M.Sc. Computer Science an der Universität Siegen.",
    aboutDescription:
      "Über Deepak Kumar Khatri, auch bekannt als Deepak Khatri: Software Engineer in Siegen, Masterstudent der Informatik (M.Sc. Computer Science) an der Universität Siegen und Informatik-Absolvent der COMSATS University Islamabad.",
    aboutOgDescription:
      "Über Deepak Kumar Khatri, Software Engineer in Siegen und Masterstudent an der Universität Siegen.",
    writingDescription:
      "Alle Essays von Deepak Kumar Khatri über Software Engineering, Systeme, KI und das Handwerk, Software zu bauen, die bleibt. Die Texte erscheinen auf Englisch.",
    writingOgDescription:
      "Alle Essays von Deepak Kumar Khatri, die neuesten zuerst.",
  },
  nav: {
    home: "Start",
    learn: "Lernen",
    writing: "Texte",
    about: "Über mich",
    primary: "Hauptnavigation",
    menu: "Menü",
    openMenu: "Menü öffnen",
    closeMenu: "Menü schließen",
    close: "Schließen",
    connect: "Kontakt",
    homeLink: "Startseite",
    work: "Projekte",
    guides: "Guides",
    contact: "Kontakt",
  },
  theme: {
    toDark: "Zum dunklen Design wechseln",
    toLight: "Zum hellen Design wechseln",
    toggle: "Design umschalten",
  },
  language: {
    group: "Sprache",
    switchTo: "Auf Deutsch lesen",
  },
  search: {
    button: "Suche",
    buttonLabel: "Diese Website durchsuchen",
    ctrl: "Strg",
    placeholder: "Essays, Guides, Lektionen und Projekte durchsuchen",
    clear: "Suche leeren",
    close: "Suche schließen",
    results: "Suchergebnisse",
    warming: "Wird geladen…",
    nothingFor: "Keine Treffer für",
    nothingHint:
      "Versuchen Sie den Namen eines Essays, Guides, einer Lektion, eines Projekts oder Tags.",
    move: "wählen",
    open: "öffnen",
    closeHint: "schließen",
    noMatches: "keine Treffer",
    match: "Treffer",
    matches: "Treffer",
    groups: {
      recent: "Zuletzt gesucht",
      goTo: "Seiten",
      latestWriting: "Neueste Texte",
      guides: "Guides",
    },
    typeLabel: {
      page: "Seiten",
      post: "Texte",
      guide: "Guides",
      lesson: "Lektionen",
      project: "Projekte",
      tag: "Tags",
      section: "In den Essays",
    },
    typeBadge: {
      page: "Seite",
      post: "Essay",
      guide: "Guide",
      lesson: "Lektion",
      project: "Projekt",
      tag: "Tag",
      section: "Abschnitt",
    },
  },
  footer: {
    available: "Offen für ausgewählte Projekte",
    pitch:
      "Ein schwieriges Problem, das erst verstanden werden will, bevor es Code braucht?",
    cta: "Kontakt aufnehmen",
    copy: "Adresse kopieren",
    copied: "Kopiert",
    based: "Ansässig in",
    basedRest: "Schreiben Sie mir über das Problem, nicht über den Stack.",
    explore: "Entdecken",
    connect: "Kontakt",
    email: "E-Mail",
    agentMarkdown: "Agent-Markdown",
    rights: "Alle Rechte vorbehalten.",
    legal: "Rechtliches",
    imprint: "Impressum",
    privacy: "Datenschutz",
    privacySettings: "Datenschutz-Einstellungen",
    colophon:
      "Next.js, Markdown und eine hartnäckige Vorliebe für schnelle Seiten.",
  },
  home: {
    portrait: "Porträt von",
    available: "Offen für ausgewählte Projekte",
    ledeStart: "Ich baue weiter.",
    ledeEnd:
      "Ich denke nur viel länger nach, bevor ich die erste Zeile schreibe.",
    where:
      "Software Engineer in Siegen. Offen für ausgewählte Projekte.",
    seeWork: "Projekte ansehen",
    emailMe: "E-Mail schreiben",
    readAs: "Lesen als",
    human: "Mensch",
    agent: "Agent",
    readAsHint:
      "Zwischen der Seite für Menschen und den Fakten wechseln, die ein KI-Agent liest",
    agentNote: "Dieselben Fakten, so wie ein KI-Agent sie liest.",
    agentFile: "agent.md öffnen",
    skyStill: "Die Sterne oben sind der echte Himmel über Siegen.",
    skyNight: "So steht der Große Wagen gerade über Siegen, um {time} Uhr.",
    skyDay:
      "In Siegen ist es {time} Uhr, das Tageslicht überstrahlt ihn. Aber genau dort steht gerade der Große Wagen.",
    statement:
      "Ich übernehme das ganze Problem, von der ersten Frage bis in den Betrieb.",
    numbers:
      "Bisher hieß das: Plattformen mit **über 500.000 Nutzern im Monat**, von mir mitgebaute Produkte mit **über 1 Mio. US-Dollar Umsatz in einem Jahr**, eine Microservice-Plattform mit **über 10.000 gleichzeitigen Nutzern** und ein Trading-Terminal, in das **über 500 Assets** live einlaufen.",
    ruleOldLabel: "Die übliche Regel",
    ruleOld: ["Never touch a", "running system."],
    ruleOldLang: "en",
    ruleNewLabel: "Meine",
    ruleNew: ["Wer weiß, wie", "es läuft, darf", "es anfassen."],
    ruleCoda: "Sonst tragen Sie auf lange Sicht die Verantwortung.",
    quote:
      "Computing is pop culture. […] Pop culture holds a disdain for history. Pop culture is all about identity and feeling like you’re participating. […] I think the same is true of most people who write code for money. They have no idea where [their culture came from].",
    quoteAuthor: "Alan Kay",
    quoteSource: "Interview mit Dr. Dobb’s Journal, 2012",
    quoteVia: "Zitiert in Martin Kleppmanns Designing Data-Intensive Applications",
    historyTitle: "Dem stimme ich zu. Deshalb fange ich mit der Geschichte an.",
    historyLead: "Bevor ich mit etwas Neuem baue, kläre ich vier Fragen:",
    historyQuestions: [
      "Warum wurde es erfunden?",
      "Für wen war es gedacht?",
      "Was hat es gelöst, was nichts anderes konnte?",
      "Wie funktioniert es wirklich?",
    ],
    historyEnd:
      "Deshalb behalte ich Dinge klar im Kopf, verstehe sie gründlich und arbeite besser mit ihnen. Und deshalb schreckt mich kein neues Tool: Jedes Tool ist die Antwort auf ein älteres Problem.",
    toolsLead: "Bisher ausgeliefert habe ich mit",
    toolsEnd: "Braucht das nächste Problem etwas anderes, dann lerne ich das.",
    workTitle: "Drei Systeme, die ich gebaut habe",
    workLead:
      "Kundennamen bleiben privat, deshalb steht hier, was jedes System tut. Die Bildschirme sind bewegte Skizzen davon und laufen mit erfundenen Daten.",
    visit: "Website besuchen",
    privateWork: "Dazu gern mehr im Gespräch",
    builtWith: "Gebaut mit",
    pathTitle: "Aus der Praxis zurück an die Uni",
    experience: "Berufserfahrung",
    education: "Studium",
    now: "Heute",
    showAll: "Alle anzeigen",
    showLess: "Weniger anzeigen",
    specialization: "Vertiefung",
    expected: "Voraussichtlich",
    guidesTitle: "Kostenlose Guides, ein Thema nach dem anderen",
    guidesLead:
      "Deepak Guides ist die Lernbibliothek, die ich nebenbei schreibe: klare Sprache, Lektionen in fester Reihenfolge, Übungen und Wiederholungen, kurz bevor man etwas vergisst.",
    allGuides: "Alle Guides",
    writingTitle: "Lange Notizen zu Systemen, Web und KI",
    allWriting: "Alle Texte",
    inEnglish: "Auf Englisch",
    empty: "Die ersten Essays entstehen gerade. Schauen Sie bald wieder vorbei.",
  },
  writing: {
    title: "Texte",
    intro:
      "die neuesten zuerst. Ausführliche Notizen zu Systemen, zum Web-Stack, zu KI und zum Handwerk, Software zu bauen, die bleibt. Zum Lesen gedacht, nicht zum Überfliegen.",
    inEnglish:
      "Die Essays selbst erscheinen auf Englisch; Navigation und Übersicht sind auf Deutsch.",
    empty: "Die ersten Essays entstehen gerade. Schauen Sie bald wieder vorbei.",
    allWriting: "Alle Texte",
    onSubject: "zu diesem Thema.",
    taggedTitle: "Texte zum Thema",
    taggedDescription: "Essays von Deepak Kumar Khatri zum Thema",
  },
  post: {
    back: "Texte",
    by: "Von",
    minRead: "Min. Lesezeit",
    updated: "Aktualisiert am",
    inEnglish: "Dieser Essay ist auf Englisch erschienen.",
    thanks: "Danke fürs Lesen. Geschrieben von",
    thanksMore: "Wenn das hilfreich war, finden Sie mehr im",
    archive: "Archiv",
    reachMe: "oder erreichen mich per",
    email: "E-Mail",
    more: "Weitere Essays",
    newer: "Neuer",
    older: "Älter",
    onThisPage: "Auf dieser Seite",
    contents: "Inhaltsverzeichnis",
  },
  guides: {
    lessons: "Lektionen",
    lesson: "Lektion",
    sections: "Abschnitte",
    min: "Min.",
    open: "Guide öffnen",
    private: "Privat",
  },
  notFound: {
    code: "Fehler 404",
    title: "Diese Seite ist vom Weg abgekommen.",
    body: "Vielleicht ist der Link fehlerhaft, oder die Seite ist umgezogen. Verloren ist hier nichts für lange. Versuchen Sie es bei den Texten oder fangen Sie auf der Startseite neu an.",
    home: "Zur Startseite",
    writing: "Zu den Texten",
  },
};

const dictionaries: Record<Locale, Dictionary> = { en, de };

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}

/** "1 essay", "3 essays"; in German "1 Essay", "3 Essays". */
export function countEssays(count: number, locale: Locale): string {
  const word = count === 1 ? "essay" : "essays";
  return `${count} ${locale === "de" ? `E${word.slice(1)}` : word}`;
}
