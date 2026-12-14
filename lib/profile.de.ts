/**
 * The German text of the portfolio. Only prose is here; dates, stacks, links
 * and order come from `profile.ts`, and every entry is matched to its English
 * original by id (projects, education) or name (companies, roles). Anything
 * missing falls back to English, so adding a project never breaks /de.
 */

import type { Profile } from "./profile";

type ProjectText = {
  name?: string;
  kind?: string;
  description?: string;
  /** Labels only, in the order of the English facts; values stay. */
  facts?: string[];
};
type RoleText = { role?: string; bullets?: string[] };
type JobText = {
  employmentType?: string;
  location?: string;
  roles?: Record<string, RoleText>;
};
type EducationText = {
  degree?: string;
  school?: string;
  location?: string;
  specialization?: string;
  department?: string;
  summary?: string;
  focus?: string[];
};

export type ProfileTranslation = Partial<
  Pick<
    Profile,
    | "role"
    | "focus"
    | "location"
    | "locationLong"
    | "region"
    | "yearsExperience"
    | "current"
    | "intro"
  >
> & {
  /** Skill group names, keyed by the English name. */
  skillGroups?: Record<string, string>;
  /** Keyed by project id. */
  projects?: Record<string, ProjectText>;
  /** Keyed by company, then role title. */
  experience?: Record<string, JobText>;
  /** Keyed by education id. */
  education?: Record<string, EducationText>;
};

export const profileDe: ProfileTranslation = {
  role: "Software Engineer",
  focus: "Softwaresysteme, durchgängig",
  location: "Siegen, Deutschland",
  locationLong: "Siegen, Nordrhein-Westfalen, Deutschland",
  region: "Nordrhein-Westfalen",
  yearsExperience: "2+ Jahre",
  current:
    "Masterstudent M.Sc. Computer Science (Complex and Intelligent Software Systems) an der Universität Siegen",

  intro: [
    "Ich bin Deepak Kumar Khatri, Softwareentwickler in Siegen. Ich entwerfe und baue Software durchgängig und vertiefe das im M.Sc. Computer Science an der Universität Siegen, mit dem Schwerpunkt Complex and Intelligent Software Systems. In den letzten Jahren habe ich Plattformen ausgeliefert, die Zehntausende Menschen nutzen, vom Echtzeit-Trading über den Unternehmensbetrieb bis zu KI-Produkten, jeweils von der Architektur bis zum Deployment in eigener Verantwortung.",
    "Auf einen Stack festgelegt bin ich nicht. Ausgeliefert habe ich mit React und Next.js, Node, FastAPI und Spring, SQL- und NoSQL-Datenbanken und großen Sprachmodellen, und ich lerne, was das nächste Problem braucht, denn jedes Tool lerne ich von dem Problem her, für das es gebaut wurde. Nach Feierabend lese ich meistens: über die Interna von Systemen, die Geschichte hinter meinen Tools und regelmäßig aktuelle Forschung. Genau darum geht es in diesem Notizbuch größtenteils.",
  ],

  skillGroups: {
    Data: "Daten",
    "AI & LLMs": "KI & LLMs",
  },

  projects: {
    trading: {
      name: "Trading-Terminal",
      kind: "Fintech / Krypto-Prop-Trading",
      facts: [
        "Assets, live über WebSockets gestreamt",
        "simuliertes Kapital pro Trader, maximal",
      ],
      description:
        "Ein Trading-Terminal von Grund auf gebaut: Candlestick-Charts in Echtzeit, Orderbücher und Ausführungspanels auf Basis von TradingView, gespeist von Live-WebSocket-Daten von Bybit für über 500 Assets. Im Einsatz für Funded Trader weltweit mit bis zu 200.000 US-Dollar simuliertem Kapital.",
    },
    erp: {
      name: "Enterprise-ERP",
      kind: "Unternehmen / Betrieb",
      facts: ["von Grund auf entwickelt", "Hinweise, Anomalieerkennung und Berichte"],
      description:
        "Ein vollständiges ERP/CRM, von Grund auf entwickelt: Personalwesen, Lohnabrechnung, Beschaffung mit Freigabe-Workflows und Dokumentenmanagement, dazu eine KI-Engine für intelligente Hinweise, Anomalieerkennung und automatische Berichte.",
    },
    commerce: {
      name: "Commerce-Plattform",
      kind: "Handel / KI",
      facts: ["gleichzeitige Nutzer", "Parameter, feinabgestimmtes Llama"],
      description:
        "Microservices, die Kassensystem, E-Commerce, Lagerverwaltung und Zahlungen für über 10.000 gleichzeitige Nutzer automatisieren, mit einem feinabgestimmten Llama 30B und einer RAG-Pipeline für Support-Automatisierung und Abfragen von unternehmensspezifischem Wissen.",
    },
  },

  experience: {
    "Zendev Studios Pvt Ltd": {
      employmentType: "Vollzeit",
      roles: {
        "Software Engineer II": {
          bullets: [
            "Leitung von Design und Entwicklung skalierbarer Systeme für Prop-Firm-Plattformen und CRM-Produkte, ausgelegt auf steigende Nutzerlast und sich wandelnde Geschäftsanforderungen.",
            "Architekturentscheidungen von der Struktur der Backend-Services und Datenbanken bis zur langfristigen Wartbarkeit wachsender Frontend-Systeme.",
            "Tägliche enge Zusammenarbeit mit Junior Engineers: Code Reviews, Begleitung von Implementierungen und Unterstützung dabei, Probleme strukturierter anzugehen.",
            "Zusammenarbeit mit Produkt- und Business-Teams, um Ideen in praxistaugliche Features zu übersetzen, oft mit frühem Einfluss auf den technischen Ansatz.",
            "Kontinuierliche Verbesserung bestehender Systeme durch Refactoring zentraler Bereiche, Abbau technischer Schulden und eine Codebasis, mit der sich leichter arbeiten lässt.",
            "Entwurf und Pflege von APIs und Datenflüssen für stark frequentierte Anwendungen mit über 500.000 Nutzern pro Monat, mit Fokus auf Performance und Zuverlässigkeit.",
            "Mitarbeit an Systemen mit über 1 Mio. US-Dollar Jahresumsatz und Verantwortung dafür, dass sie stabil und skalierbar blieben.",
            "Festlegung von Entwicklungsstandards und Einsatz für saubereren, einheitlicheren Code im gesamten Team.",
            "Behebung von Produktionsproblemen im laufenden Betrieb, vom Debugging bis zur Lösung, ohne das Geschäft auszubremsen.",
          ],
        },
        "Software Engineer I": {
          bullets: [
            "Arbeit über den gesamten MERN-Stack und Next.js hinweg: Aufbau und Pflege von Prop-Firm-Plattformen und internen CRM-Systemen für das Tagesgeschäft.",
            "Verantwortung für die Frontend-Entwicklung mehrerer Produkte, vom Neubau von Oberflächen bis zum Aufräumen bestehender Codebasen und der Verbesserung ihrer Performance.",
            "Mitarbeit an Systemen mit über 500.000 Nutzern pro Monat, mit Fokus auf Stabilität, kurze Reaktionszeiten und eine flüssige Nutzererfahrung unter Last.",
            "Zentrale Rolle bei der Entwicklung von Plattformen, die innerhalb eines Jahres über 1 Mio. US-Dollar Umsatz erzielten.",
            "Enge Zusammenarbeit mit Designern, Backend Engineers und Stakeholdern, um aus groben Ideen funktionierende Produkte zu machen.",
            "Beseitigung von Performance-Engpässen in Frontend und Backend: kürzere Ladezeiten und Anwendungen, die sich schneller und zuverlässiger anfühlen.",
            "Entwicklung wiederverwendbarer Komponenten und eine Codestruktur, die dem Team die weitere Entwicklung erleichtert.",
            "Arbeit an echten geschäftlichen Problemen, darunter User Flows, Dashboards und operative Tools, auf die sich Teams im Alltag verlassen.",
          ],
        },
      },
    },
    "enfusionize™ | AI Launch and Revenue Systems": {
      employmentType: "Freiberuflich",
      location: "PO Box 502, San Diego, CA 92029, USA / Remote",
      roles: {
        "Artificial Intelligence Engineer": {
          bullets: [
            "Leitung von Forschung, Entwicklung und produktiver Umsetzung von Post Gen, einem GenAI-SaaS-Tool, das Anthropic Claude für Texte und Stable Diffusion 3.5 Ultra für Bilder zu Social-Media-Posts nutzt.",
            "Aufbau einer Prompt-Chaining-Pipeline für multimodale Inhalte aus Text und Bild, mit konfigurierbarer Tonalität, Themen und Hashtags.",
            "Entwicklung automatischer, markenkonformer Pipelines zur Bildgenerierung auf Basis von Farb- und Logoanalyse mit OpenCV und PIL.",
            "Konzeption und Auswertung von Experimenten mit KI-Agenten mittels Prompt Engineering und Retrieval-Augmented Generation (RAG), um Genauigkeit und Relevanz der Ergebnisse zu verbessern.",
          ],
        },
      },
    },
  },

  education: {
    "siegen-msc": {
      school: "Universität Siegen",
      location: "Siegen, Deutschland",
      department: "Department Elektrotechnik und Informatik",
      summary:
        "Ein englischsprachiger Master rund um zwei Fragen: wie große Softwaresysteme entworfen, abgesichert und über ihre Lebensdauer gesund gehalten werden, und wie sich maschinelles Lernen sauber in sie einbauen lässt. Die formale Seite der Arbeit, die ich ohnehin ausliefere, eine Ebene tiefer.",
      focus: [
        "Software Engineering",
        "Maschinelles Lernen",
        "Softwarequalität",
        "Wartung und Evolution",
      ],
    },
    "comsats-bs": {
      location: "Islamabad, Pakistan",
      summary:
        "Das Informatik-Fundament von der COMSATS University Islamabad, auf dem die Arbeit in diesem Portfolio aufbaut: Full-Stack-Systeme, KI-Produkte und Software, die im Produktivbetrieb besteht.",
    },
  },
};
