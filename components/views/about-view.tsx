import Link from "next/link";
import type { ReactNode } from "react";
import { site } from "@/lib/site";
import { localizePath, type Locale } from "@/lib/i18n/config";
import { getProfile } from "@/lib/i18n/profile";
import { GermanFlag } from "@/components/german-flag";
import { ConsentSettingsButton } from "@/components/consent/consent-settings-button";
import { JsonLd } from "@/components/json-ld";
import {
  breadcrumbSchema,
  graph,
  profilePageSchema,
} from "@/lib/structured-data";

const h2 = "!mt-12 font-display text-2xl font-medium tracking-tight";

function H2({ children }: { children: ReactNode }) {
  return (
    <h2 className="!mt-14 text-[clamp(1.6rem,2.3vw,2.1rem)] font-semibold leading-[1.1] text-ink">
      {children}
    </h2>
  );
}

/** A quotation set apart in the story, always in its original English. */
function PullQuote({ cite, children }: { cite: string; children: ReactNode }) {
  return (
    <figure className="!mt-6 grid gap-3">
      <blockquote lang="en" className="text-[1.35rem] leading-snug text-ink">
        <p>&ldquo;{children}&rdquo;</p>
      </blockquote>
      <figcaption className="label">{cite}</figcaption>
    </figure>
  );
}

function ReadTheWriting({ locale, label }: { locale: Locale; label: string }) {
  return (
    <p className="!mt-14">
      <Link
        href={localizePath("/writing", locale)}
        className="folio-btn folio-btn--solid"
      >
        {label}
      </Link>
    </p>
  );
}

function Contact({
  children,
}: {
  children: (links: {
    email: (label: string) => ReactNode;
    github: (label: string) => ReactNode;
    rss: (label: string) => ReactNode;
  }) => ReactNode;
}) {
  return (
    <p className="text-muted">
      {children({
        email: (label) => (
          <a href={`mailto:${site.author.email}`} className="link text-ink">
            {label}
          </a>
        ),
        github: (label) => (
          <a
            href={`https://github.com/${site.author.github}`}
            className="link text-ink"
            rel="me noopener noreferrer"
          >
            {label}
          </a>
        ),
        rss: (label) => (
          <Link href="/feed.xml" className="link text-ink">
            {label}
          </Link>
        ),
      })}
    </p>
  );
}

/** A quiet "based in" line with the flag, under the page title. */
function Place({ label }: { label: string }) {
  return (
    <p className="label mt-6 inline-flex items-center gap-2.5 text-ink">
      <GermanFlag className="w-[1.05rem]" />
      {label}
    </p>
  );
}

function English() {
  const profile = getProfile("en");
  const [job] = profile.experience;

  return (
    <>
      <header className="border-b border-line py-14 sm:py-20">
        <p className="label mb-5">About</p>
        <h1 className="max-w-2xl text-balance font-display text-4xl font-medium leading-tight tracking-tight sm:text-5xl">
          I&rsquo;m {site.author.name}, a software engineer who builds across
          the whole stack and the AI on top of it.
        </h1>
        <Place label={profile.locationLong} />
      </header>

      <div className="max-w-2xl space-y-6 py-12 font-serif text-lg leading-relaxed text-ink sm:py-14">
        <p>
          For the last {profile.yearsExperience} I&rsquo;ve been shipping web
          products and AI-powered SaaS, and these days I work from Siegen, in
          North Rhine-Westphalia, Germany. I studied computer science at
          COMSATS University Islamabad, and I use the fuller name Deepak Kumar
          Khatri here so my work is easier to distinguish from other Deepak
          Kumars. I like owning things end to end: sketching the architecture,
          designing the API, building the interface, and then living with it
          in production and making it faster. The work I&rsquo;m proudest of
          tends to be the kind real people use every day, from trading
          terminals to enterprise systems serving tens of thousands of users.
        </p>
        <p>
          I genuinely enjoy both halves of the stack. On the frontend I care
          about interfaces that feel fast and considered; on the backend I
          care about systems that stay calm under load. Lately a lot of my
          time goes into the layer between them, wiring large language models
          into real products with RAG pipelines, fine-tuning, and agents that
          do something useful rather than something flashy.
        </p>
        <p>
          The thread through all of it is that I love learning. New tooling,
          the internals of systems I depend on, and a steady stream of AI
          research papers that I try to actually understand rather than just
          bookmark. This site is where I write that learning down, partly to
          teach, mostly to make sure I really got it.
        </p>

        <h2 className={h2}>Studying in Siegen</h2>
        <p>
          In Siegen I&rsquo;m taking an M.Sc. in Computer Science at the
          University of Siegen (Universit&auml;t Siegen), the English-taught
          master&rsquo;s of its Department of Electrical Engineering and
          Computer Science. My specialization is Complex and Intelligent
          Software Systems (CISS): how large software systems are designed,
          assured, maintained and evolved, and how machine learning is
          engineered into them.
        </p>
        <p>
          It maps closely onto the problems I already meet at work, from
          architecture that has to survive growth to AI features that have to
          hold up in production. The degree is where I take those a level
          deeper, with the theory underneath them.
        </p>

        <h2 className={h2}>What I&rsquo;m doing now</h2>
        <p>
          The master&rsquo;s in Siegen has my full attention. Until September
          2026 I was a {job.roles[0].role} at {job.company}, leading scalable
          systems for prop firm platforms and CRM products used by
          high-traffic businesses. Before that I led an AI engineering team
          for US clients, designing retrieval pipelines and fine-tuned models.
        </p>

        <h2 className={h2}>What you&rsquo;ll find here</h2>
        <p>
          Long-form notes on the things I keep relearning: systems and
          networking, the internals of the languages I use, the craft of
          writing code that lasts, and what I take away from the AI papers
          worth reading. No listicles, no hot takes. Just the explanations I
          wish I&rsquo;d had.
        </p>

        <h2 className={h2}>Elsewhere</h2>
        <Contact>
          {({ email, github, rss }) => (
            <>
              The fastest way to reach me is {email("email")}. My code lives on{" "}
              {github("GitHub")}, and new essays go out over {rss("RSS")}.
            </>
          )}
        </Contact>

        <h2 className={h2}>Colophon</h2>
        <p className="text-muted">
          Built with Next.js and React, styled by hand with Tailwind, and
          written in plain Markdown rendered at build time. Set in{" "}
          <span className="text-ink">Hanken Grotesk</span> for headings and
          reading, and <span className="text-ink">JetBrains Mono</span> for
          code. Google Analytics runs only if you agree to it, and you can
          change that at any time in the{" "}
          <ConsentSettingsButton
            label="privacy settings"
            className="link cursor-pointer text-ink"
          />
          .
        </p>

        <ReadTheWriting locale="en" label="Read the writing" />
      </div>
    </>
  );
}

function German() {
  const profile = getProfile("de");
  const [job] = profile.experience;

  return (
    <>
      <header className="border-b border-line py-14 sm:py-20">
        <p className="label mb-5">Über mich</p>
        <h1 className="max-w-2xl text-balance font-display text-4xl font-medium leading-tight tracking-tight sm:text-5xl">
          Ich bin {site.author.name} und entwickle Software über den ganzen
          Stack hinweg, samt der KI, die darauf aufsetzt.
        </h1>
        <Place label={profile.locationLong} />
      </header>

      <div className="max-w-2xl space-y-6 py-12 font-serif text-lg leading-relaxed text-ink sm:py-14">
        <p>
          Seit mehr als zwei Jahren liefere ich Webprodukte und KI-gestützte
          SaaS aus, heute von Siegen in Nordrhein-Westfalen aus. Informatik
          habe ich an der COMSATS University Islamabad studiert, und ich
          verwende hier den vollen Namen Deepak Kumar Khatri, damit sich meine
          Arbeit leichter von der anderer Deepak Kumars unterscheiden lässt.
          Ich übernehme Dinge gern von Anfang bis Ende: die Architektur
          skizzieren, die API entwerfen, die Oberfläche bauen und dann damit im
          Produktivbetrieb leben und sie schneller machen. Am meisten stolz bin
          ich auf Arbeit, die echte Menschen jeden Tag nutzen, von
          Trading-Terminals bis zu Unternehmenssystemen für Zehntausende
          Nutzer.
        </p>
        <p>
          Beide Hälften des Stacks machen mir wirklich Freude. Im Frontend
          sind mir Oberflächen wichtig, die sich schnell und durchdacht
          anfühlen; im Backend Systeme, die unter Last ruhig bleiben. In
          letzter Zeit fließt viel meiner Zeit in die Schicht dazwischen: große
          Sprachmodelle mit RAG-Pipelines, Fine-Tuning und Agenten in echte
          Produkte einbauen, die etwas Nützliches tun statt etwas
          Spektakuläres.
        </p>
        <p>
          Der rote Faden durch all das ist, dass ich gern lerne. Neue Tools,
          die Interna der Systeme, auf die ich mich verlasse, und ein stetiger
          Strom an KI-Forschung, die ich wirklich verstehen und nicht nur als
          Lesezeichen ablegen will. Auf dieser Seite schreibe ich das Gelernte
          auf, zum Teil, um es weiterzugeben, vor allem aber, um sicher zu
          sein, dass ich es wirklich verstanden habe.
        </p>

        <h2 className={h2}>Studium in Siegen</h2>
        <p>
          In Siegen studiere ich im M.Sc. Computer Science an der Universität
          Siegen, dem englischsprachigen Master des Departments Elektrotechnik
          und Informatik. Meine Vertiefung ist Complex and Intelligent Software
          Systems (CISS): wie große Softwaresysteme entworfen, abgesichert,
          gewartet und weiterentwickelt werden und wie sich maschinelles Lernen
          sauber in sie einbauen lässt.
        </p>
        <p>
          Das deckt sich eng mit den Problemen, die mir im Beruf ohnehin
          begegnen, von Architektur, die Wachstum überstehen muss, bis zu
          KI-Funktionen, die sich im Produktivbetrieb bewähren müssen. Im
          Studium gehe ich diesen Fragen eine Ebene tiefer nach, mit der
          Theorie, die darunter liegt.
        </p>

        <h2 className={h2}>Was ich gerade mache</h2>
        <p>
          Meine volle Aufmerksamkeit gilt dem Master in Siegen. Bis September
          2026 war ich {job.roles[0].role} bei {job.company} und habe
          skalierbare Systeme für Prop-Firm-Plattformen und CRM-Produkte
          verantwortet, die von stark frequentierten Unternehmen genutzt
          werden. Davor habe ich ein KI-Engineering-Team für Kunden in den USA
          geleitet und Retrieval-Pipelines sowie feinabgestimmte Modelle
          entworfen.
        </p>

        <h2 className={h2}>Was Sie hier finden</h2>
        <p>
          Ausführliche Notizen zu den Dingen, die ich immer wieder neu lerne:
          Systeme und Netzwerke, die Interna der Sprachen, die ich nutze, das
          Handwerk, Code zu schreiben, der bleibt, und was ich aus lesenswerten
          KI-Papers mitnehme. Keine Listicles, keine Hot Takes. Nur die
          Erklärungen, die ich mir selbst gewünscht hätte. Die Essays erscheinen
          auf Englisch.
        </p>

        <h2 className={h2}>Anderswo</h2>
        <Contact>
          {({ email, github, rss }) => (
            <>
              Am schnellsten erreichen Sie mich per {email("E-Mail")}. Mein
              Code liegt auf {github("GitHub")}, und neue Essays erscheinen per{" "}
              {rss("RSS")}.
            </>
          )}
        </Contact>

        <h2 className={h2}>Kolophon</h2>
        <p className="text-muted">
          Gebaut mit Next.js und React, von Hand mit Tailwind gestaltet und in
          schlichtem Markdown geschrieben, das beim Build gerendert wird.
          Gesetzt in <span className="text-ink">Hanken Grotesk</span> für
          Überschriften und Fließtext und in{" "}
          <span className="text-ink">JetBrains Mono</span> für Code. Google
          Analytics läuft nur mit Ihrer Zustimmung, und die lässt sich
          jederzeit in den{" "}
          <ConsentSettingsButton
            label="Datenschutz-Einstellungen"
            className="link cursor-pointer text-ink"
          />{" "}
          ändern.
        </p>

        <ReadTheWriting locale="de" label="Zu den Texten" />
      </div>
    </>
  );
}

type AboutCopy = {
  title: ReactNode;
  facts: {
    based: string;
    studying: string;
    previously: string;
    experience: string;
    from: string;
    elsewhere: string;
    email: string;
  };
  body: ReactNode;
};

function english(): AboutCopy {
  const profile = getProfile("en");
  const [job] = profile.experience;

  return {
    title: (
      <>
        I&rsquo;m {site.author.name}, a software engineer who finds out why a
        thing exists <em>before touching it.</em>
      </>
    ),
    facts: {
      based: "Based in",
      studying: "Studying",
      previously: "Previously",
      experience: "Experience",
      from: "From",
      elsewhere: "Elsewhere",
      email: "Email",
    },
    body: (
      <>
        <p className="text-[1.2rem] leading-relaxed text-ink">
          {`For the last ${profile.yearsExperience} I\u2019ve been shipping web products`}{" "}
          and AI-powered SaaS, and these days I work from Siegen, in
          North Rhine-Westphalia, Germany. I studied computer science at
          COMSATS University Islamabad, and I use the fuller name Deepak Kumar
          Khatri here so my work is easier to distinguish from other Deepak
          Kumars. I like owning things end to end: sketching the architecture,
          designing the API, building the interface, and then living with it in
          production and making it faster. The work I&rsquo;m proudest of tends
          to be the kind real people use every day, from trading terminals to
          enterprise systems serving tens of thousands of users.
        </p>
        <p>
          I don&rsquo;t think of my work in halves of a stack. In an interface I
          care about things that feel fast and considered; in a backend, about
          systems that stay calm under load; with language models, about RAG
          pipelines, fine-tuning and agents that do something useful rather
          than something flashy. The layer matters less to me than the problem.
        </p>
        <p>
          The thread through all of it is that I love learning. New tooling, the
          internals of systems I depend on, and a steady stream of AI research
          papers that I try to actually understand rather than just bookmark.
          This site is where I write that learning down, partly to teach,
          mostly to make sure I really got it.
        </p>

        <H2>How I learn</H2>
        <PullQuote cite="Alan Kay, Dr Dobb’s Journal, 2012">
          Pop culture holds a disdain for history. [&hellip;] I think the same is
          true of most people who write code for money. They have no idea where
          [their culture came from].
        </PullQuote>
        <p>
          I first met that line in Martin Kleppmann&rsquo;s Designing
          Data-Intensive Applications, and I agree with it. I try to be the
          exception: when I learn something, I start with its history. Why was
          it invented, who was it for, and what problem did it solve that
          nothing else could? Those answers are why I remember things clearly
          and understand them deeply, and why the work I build on them is
          better.
        </p>
        <p>
          It is also why I don&rsquo;t follow the old rule, &ldquo;if it works,
          don&rsquo;t touch it.&rdquo; Mine is{" "}
          <span className="text-ink">
            if you know how it works, touch it.
          </span>{" "}
          Otherwise, in the long run, the accountability is yours.
        </p>

        <H2>Studying in Siegen</H2>
        <p>
          In Siegen I&rsquo;m taking an M.Sc. in Computer Science at the
          University of Siegen (Universit&auml;t Siegen), the English-taught
          master&rsquo;s of its Department of Electrical Engineering and
          Computer Science. My specialization is Complex and Intelligent
          Software Systems (CISS): how large software systems are designed,
          assured, maintained and evolved, and how machine learning is
          engineered into them.
        </p>
        <p>
          It maps closely onto the problems I already meet at work, from
          architecture that has to survive growth to AI features that have to
          hold up in production. The degree is where I take those a level
          deeper, with the theory underneath them.
        </p>

        <H2>What I&rsquo;m doing now</H2>
        <p>
          The master&rsquo;s in Siegen has my full attention. Until September
          2026 I was a {job.roles[0].role} at {job.company}, leading scalable
          systems for prop firm platforms and CRM products used by high-traffic
          businesses. Before that I led an AI engineering team for US clients,
          designing retrieval pipelines and fine-tuned models.
        </p>

        <H2>What you&rsquo;ll find here</H2>
        <p>
          Long-form notes on the things I keep relearning: systems and
          networking, the internals of the languages I use, the craft of
          writing code that lasts, and what I take away from the AI papers
          worth reading.
        </p>

        <H2>Elsewhere</H2>
        <Contact>
          {({ email, github, rss }) => (
            <>
              The fastest way to reach me is {email("email")}. My code lives on{" "}
              {github("GitHub")}, and new essays go out over {rss("RSS")}.
            </>
          )}
        </Contact>

        <H2>Colophon</H2>
        <p className="text-muted">
          Built with Next.js and React, styled by hand with Tailwind, and
          written in plain Markdown rendered at build time. Set in Mona Sans,
          with Martian Mono for code. The town is a drawing of Siegen: the
          Oberes Schloss, the Krönchen on the tower of the Nikolaikirche, and
          the hills behind them. The stars over it on the home page are not a
          picture. Their positions are worked out for Siegen every minute.
          Google Analytics runs only if you agree to it, and you can change
          that at any time in the{" "}
          <ConsentSettingsButton
            label="privacy settings"
            className="link cursor-pointer text-ink"
          />
          .
        </p>

        <ReadTheWriting locale="en" label="Read the writing" />
      </>
    ),
  };
}

function german(): AboutCopy {
  const profile = getProfile("de");
  const [job] = profile.experience;

  return {
    title: (
      <>
        Ich bin {site.author.name}, Software Engineer, und finde heraus, warum
        etwas existiert, <em>bevor ich es anfasse.</em>
      </>
    ),
    facts: {
      based: "Standort",
      studying: "Studium",
      previously: "Zuvor",
      experience: "Erfahrung",
      from: "Herkunft",
      elsewhere: "Anderswo",
      email: "E-Mail",
    },
    body: (
      <>
        <p className="text-[1.2rem] leading-relaxed text-ink">
          Seit mehr als zwei Jahren liefere ich Webprodukte und KI-gestützte
          SaaS aus, heute von Siegen in Nordrhein-Westfalen aus. Informatik habe
          ich an der COMSATS University Islamabad studiert, und ich verwende
          hier den vollen Namen Deepak Kumar Khatri, damit sich meine Arbeit
          leichter von der anderer Deepak Kumars unterscheiden lässt. Ich
          übernehme Dinge gern von Anfang bis Ende: die Architektur skizzieren,
          die API entwerfen, die Oberfläche bauen und dann damit im
          Produktivbetrieb leben und sie schneller machen. Am meisten stolz bin
          ich auf Arbeit, die echte Menschen jeden Tag nutzen, von
          Trading-Terminals bis zu Unternehmenssystemen für Zehntausende Nutzer.
        </p>
        <p>
          In Hälften eines Stacks denke ich nicht. Bei Oberflächen sind mir
          Dinge wichtig, die sich schnell und durchdacht anfühlen; im Backend
          Systeme, die unter Last ruhig bleiben; bei Sprachmodellen
          RAG-Pipelines, Fine-Tuning und Agenten, die etwas Nützliches tun statt
          etwas Spektakuläres. Die Schicht ist mir weniger wichtig als das
          Problem.
        </p>
        <p>
          Der rote Faden durch all das ist, dass ich gern lerne. Neue Tools, die
          Interna der Systeme, auf die ich mich verlasse, und ein stetiger Strom
          an KI-Forschung, die ich wirklich verstehen und nicht nur als
          Lesezeichen ablegen will. Auf dieser Seite schreibe ich das Gelernte
          auf, zum Teil, um es weiterzugeben, vor allem aber, um sicher zu sein,
          dass ich es wirklich verstanden habe.
        </p>

        <H2>Wie ich lerne</H2>
        <PullQuote cite="Alan Kay, Dr. Dobb’s Journal, 2012">
          Pop culture holds a disdain for history. [&hellip;] I think the same is
          true of most people who write code for money. They have no idea where
          [their culture came from].
        </PullQuote>
        <p>
          Begegnet ist mir dieser Satz in Martin Kleppmanns Designing
          Data-Intensive Applications, und ich stimme ihm zu. Ich versuche, die
          Ausnahme zu sein: Wenn ich etwas lerne, fange ich mit seiner
          Geschichte an. Warum wurde es erfunden, für wen war es gedacht, und
          welches Problem hat es gelöst, das nichts anderes lösen konnte? Diese
          Antworten sind der Grund, warum ich Dinge klar im Kopf behalte und
          gründlich verstehe, und warum die Arbeit, die ich darauf aufbaue,
          besser wird.
        </p>
        <p>
          Deshalb halte ich auch nichts von der alten Regel &bdquo;
          <span lang="en">Never touch a running system</span>&ldquo;. Meine
          lautet:{" "}
          <span className="text-ink">
            Wer weiß, wie es läuft, darf es anfassen.
          </span>{" "}
          Sonst tragen Sie auf lange Sicht die Verantwortung.
        </p>

        <H2>Studium in Siegen</H2>
        <p>
          In Siegen studiere ich im M.Sc. Computer Science an der Universität
          Siegen, dem englischsprachigen Master des Departments Elektrotechnik
          und Informatik. Meine Vertiefung ist Complex and Intelligent Software
          Systems (CISS): wie große Softwaresysteme entworfen, abgesichert,
          gewartet und weiterentwickelt werden und wie sich maschinelles Lernen
          sauber in sie einbauen lässt.
        </p>
        <p>
          Das deckt sich eng mit den Problemen, die mir im Beruf ohnehin
          begegnen, von Architektur, die Wachstum überstehen muss, bis zu
          KI-Funktionen, die sich im Produktivbetrieb bewähren müssen. Im
          Studium gehe ich diesen Fragen eine Ebene tiefer nach, mit der
          Theorie, die darunter liegt.
        </p>

        <H2>Was ich gerade mache</H2>
        <p>
          Meine volle Aufmerksamkeit gilt dem Master in Siegen. Bis September
          2026 war ich {job.roles[0].role} bei {job.company} und habe skalierbare
          Systeme für Prop-Firm-Plattformen und CRM-Produkte verantwortet, die
          von stark frequentierten Unternehmen genutzt werden. Davor habe ich
          ein KI-Engineering-Team für Kunden in den USA geleitet und
          Retrieval-Pipelines sowie feinabgestimmte Modelle entworfen.
        </p>

        <H2>Was Sie hier finden</H2>
        <p>
          Ausführliche Notizen zu den Dingen, die ich immer wieder neu lerne:
          Systeme und Netzwerke, die Interna der Sprachen, die ich nutze, das
          Handwerk, Code zu schreiben, der bleibt, und was ich aus lesenswerten
          KI-Papers mitnehme. Die Essays erscheinen auf Englisch.
        </p>

        <H2>Anderswo</H2>
        <Contact>
          {({ email, github, rss }) => (
            <>
              Am schnellsten erreichen Sie mich per {email("E-Mail")}. Mein Code
              liegt auf {github("GitHub")}, und neue Essays erscheinen per{" "}
              {rss("RSS")}.
            </>
          )}
        </Contact>

        <H2>Kolophon</H2>
        <p className="text-muted">
          Gebaut mit Next.js und React, von Hand mit Tailwind gestaltet und in
          schlichtem Markdown geschrieben, das beim Build gerendert wird.
          Gesetzt in Mona Sans, mit Martian Mono für Code. Die Stadt ist eine
          Zeichnung von Siegen: das Obere Schloss, das Krönchen auf dem Turm
          der Nikolaikirche und die Hügel dahinter. Die Sterne darüber auf der
          Startseite sind kein Bild, ihre Positionen werden jede Minute für
          Siegen berechnet. Google Analytics läuft nur mit Ihrer Zustimmung,
          und die lässt sich jederzeit in den{" "}
          <ConsentSettingsButton
            label="Datenschutz-Einstellungen"
            className="link cursor-pointer text-ink"
          />{" "}
          ändern.
        </p>

        <ReadTheWriting locale="de" label="Zu den Texten" />
      </>
    ),
  };
}

export function AboutView({ locale }: { locale: Locale }) {
  const home = locale === "de" ? "Start" : "Home";
  const about = locale === "de" ? "Über mich" : "About";

  return (
    <>
      <JsonLd
        data={graph(
          profilePageSchema("/about", locale),
          breadcrumbSchema([
            { name: home, path: localizePath("/", locale) },
            { name: about, path: localizePath("/about", locale) },
          ])
        )}
      />
      <div className="mx-auto max-w-3xl px-5 sm:px-6">
        {locale === "de" ? <German /> : <English />}
      </div>
    </>
  );
}
