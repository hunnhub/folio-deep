import Link from "next/link";
import type { ReactNode } from "react";
import { formatDate } from "@/lib/format";
import { localizePath, type Locale } from "@/lib/i18n/config";
import { legal, requireLegalAddress } from "@/lib/legal";
import { ConsentSettingsButton } from "@/components/consent/consent-settings-button";

/**
 * The Impressum and the privacy policy, in German (legally binding) and
 * English (a courtesy translation). Facts about the operator come from
 * lib/legal.ts so both pages and both languages always agree.
 */

const h2 = "font-display text-xl font-bold tracking-tight text-ink";

function Shell({
  kicker,
  title,
  updated,
  note,
  children,
}: {
  kicker: string;
  title: string;
  updated: string;
  note?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-3xl px-[var(--gutter,1.25rem)]">
      <header className="border-b border-line-strong py-14 sm:py-20">
        <p className="label mb-5">{kicker}</p>
        <h1 className="font-display text-4xl font-bold leading-[1] tracking-tight [--wdth:104] sm:text-6xl">
          {title}
        </h1>
        <p className="label mt-5 text-faint">{updated}</p>
        {note && (
          <p className="mt-6 max-w-2xl rounded-lg border border-line bg-surface/50 px-4 py-3 text-sm leading-relaxed text-muted">
            {note}
          </p>
        )}
      </header>
      <div className="max-w-2xl space-y-10 py-12 text-[1.02rem] leading-relaxed text-muted sm:py-14 [&_strong]:font-semibold [&_strong]:text-ink">
        {children}
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className={h2}>{title}</h2>
      {children}
    </section>
  );
}

function List({ children }: { children: ReactNode }) {
  return (
    <ul className="space-y-2 [&>li]:relative [&>li]:pl-5 [&>li]:before:absolute [&>li]:before:left-0 [&>li]:before:top-[0.7em] [&>li]:before:h-1.5 [&>li]:before:w-1.5 [&>li]:before:rounded-full [&>li]:before:bg-accent/70">
      {children}
    </ul>
  );
}

function Code({ children }: { children: ReactNode }) {
  return (
    <code className="rounded bg-surface px-1.5 py-0.5 font-mono text-[0.8em] text-ink">
      {children}
    </code>
  );
}

function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} className="link text-ink" rel="noopener noreferrer">
      {children}
    </a>
  );
}

/** Name and postal address, as § 5 DDG requires. Used by the Impressum only. */
function Operator({ locale }: { locale: Locale }) {
  const address = requireLegalAddress();

  return (
    <address className="not-italic text-ink">
      {legal.name}
      <br />
      {address ? (
        <>
          {address.extra && (
            <>
              {address.extra}
              <br />
            </>
          )}
          {address.street}
          <br />
          {address.postalCode} {address.city}
          <br />
          {address.country[locale]}
        </>
      ) : (
        <span className="mt-2 block rounded-md border border-accent/40 bg-accent/5 px-3 py-2 font-mono text-[0.8rem] text-accent">
          {locale === "de"
            ? "Postanschrift fehlt: in lib/legal.ts eintragen."
            : "Postal address missing: fill it in in lib/legal.ts."}
        </span>
      )}
    </address>
  );
}

function ContactLines({ locale }: { locale: Locale }) {
  return (
    <p>
      {locale === "de" ? "E-Mail" : "Email"}:{" "}
      <a href={`mailto:${legal.email}`} className="link text-ink">
        {legal.email}
      </a>
    </p>
  );
}

function SettingsLink({ label }: { label: string }) {
  return (
    <ConsentSettingsButton
      label={label}
      className="link cursor-pointer text-ink"
    />
  );
}

/* ── Impressum ─────────────────────────────────────────────────────────── */

export function ImprintView({ locale }: { locale: Locale }) {
  const updated = formatDate(legal.updated, locale);

  if (locale === "de") {
    return (
      <Shell kicker="Rechtliches" title="Impressum" updated={`Stand: ${updated}`}>
        <Section title="Angaben gemäß § 5 DDG">
          <Operator locale="de" />
        </Section>

        <Section title="Kontakt">
          <ContactLines locale="de" />
        </Section>

        <Section title="Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV">
          <p>{legal.name}, Anschrift wie oben.</p>
        </Section>

        <Section title="Verbraucherstreitbeilegung">
          <p>
            Ich bin weder bereit noch verpflichtet, an
            Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle
            teilzunehmen.
          </p>
        </Section>

        <Section title="Haftung für Inhalte">
          <p>
            Die Inhalte dieser Website erstelle ich mit Sorgfalt, kann für ihre
            Richtigkeit, Vollständigkeit und Aktualität aber keine Gewähr
            übernehmen. Für eigene Inhalte bin ich nach den allgemeinen Gesetzen
            verantwortlich. Die Texte und Guides sind persönliche Notizen und
            Lernmaterial; sie ersetzen keine fachliche Beratung.
          </p>
        </Section>

        <Section title="Haftung für Links">
          <p>
            Diese Website verlinkt auf externe Websites, auf deren Inhalte ich
            keinen Einfluss habe. Für diese Inhalte ist der jeweilige Anbieter
            verantwortlich. Zum Zeitpunkt der Verlinkung waren keine
            Rechtsverstöße erkennbar. Werden mir Rechtsverletzungen bekannt,
            entferne ich den betreffenden Link umgehend.
          </p>
        </Section>

        <Section title="Urheberrecht">
          <p>
            Texte, Grafiken und Code auf dieser Website stammen, soweit nicht
            anders gekennzeichnet, von mir und unterliegen dem deutschen
            Urheberrecht. Eine Vervielfältigung oder Verbreitung über die
            gesetzlich erlaubte Nutzung hinaus bedarf meiner vorherigen
            Zustimmung. Logos von Unternehmen und Hochschulen sowie
            Produktnamen sind Marken ihrer jeweiligen Inhaber und dienen hier
            nur der Kennzeichnung.
          </p>
        </Section>

        <p>
          Wie diese Website mit personenbezogenen Daten umgeht, steht in der{" "}
          <Link href={localizePath("/privacy", "de")} className="link text-ink">
            Datenschutzerklärung
          </Link>
          .
        </p>
      </Shell>
    );
  }

  return (
    <Shell
      kicker="Legal"
      title="Imprint"
      updated={`Last updated ${updated}`}
      note={
        <>
          The legal notice (Impressum) required by German law. This English
          version is a courtesy translation; the{" "}
          <Link href={localizePath("/imprint", "de")} className="link text-ink" hrefLang="de">
            German version
          </Link>{" "}
          is legally binding.
        </>
      }
    >
      <Section title="Information pursuant to § 5 DDG (German Digital Services Act)">
        <Operator locale="en" />
      </Section>

      <Section title="Contact">
        <ContactLines locale="en" />
      </Section>

      <Section title="Responsible for content under § 18(2) MStV (German Interstate Media Treaty)">
        <p>{legal.name}, address as above.</p>
      </Section>

      <Section title="Consumer dispute resolution">
        <p>
          I am neither willing nor obliged to take part in dispute resolution
          proceedings before a consumer arbitration board.
        </p>
      </Section>

      <Section title="Liability for content">
        <p>
          I write the content of this site with care, but I cannot guarantee
          that it is accurate, complete, or up to date. I am responsible for my
          own content under general law. The essays and guides are personal
          notes and learning material, not professional advice.
        </p>
      </Section>

      <Section title="Liability for links">
        <p>
          This site links to external websites whose content I do not control;
          their operators are responsible for it. No legal violations were
          apparent when the links were set. If I learn of any, I will remove
          the link promptly.
        </p>
      </Section>

      <Section title="Copyright">
        <p>
          Unless marked otherwise, the text, graphics, and code on this site
          are my own work and protected by German copyright law. Copying or
          distributing them beyond what the law allows requires my prior
          consent. Company and university logos and product names are
          trademarks of their owners and are used here only to identify them.
        </p>
      </Section>

      <p>
        How this site handles personal data is explained in the{" "}
        <Link href="/privacy" className="link text-ink">
          privacy policy
        </Link>
        .
      </p>
    </Shell>
  );
}

/* ── Privacy policy ───────────────────────────────────────────────────── */

export function PrivacyView({ locale }: { locale: Locale }) {
  const updated = formatDate(legal.updated, locale);
  const { authority } = legal;

  if (locale === "de") {
    return (
      <Shell
        kicker="Rechtliches"
        title="Datenschutzerklärung"
        updated={`Stand: ${updated}`}
      >
        <Section title="Auf einen Blick">
          <List>
            <li>
              Es gibt keine Benutzerkonten, keine Kommentare und keine
              Formulare.
            </li>
            <li>
              Die Website liegt bei Vercel. Dabei fallen technisch notwendige
              Verbindungsdaten an.
            </li>
            <li>
              <strong>Google Analytics läuft nur mit Ihrer Einwilligung.</strong>{" "}
              Ohne Zustimmung wird nichts von Google geladen.
            </li>
            <li>
              Einstellungen wie Design, Sprache und Lernfortschritt bleiben in
              Ihrem Browser.
            </li>
            <li>
              Schriften und Logos liefert die Website selbst aus; ohne
              Einwilligung werden keine Inhalte von Drittanbietern geladen.
            </li>
          </List>
        </Section>

        <Section title="Verantwortlicher">
          <p className="text-ink">{legal.name}</p>
          <ContactLines locale="de" />
          <p>
            Die Postanschrift steht im{" "}
            <Link href={localizePath("/imprint", "de")} className="link text-ink">
              Impressum
            </Link>
            .
          </p>
          <p>
            Ich betreibe diese Website als Privatperson. Einen
            Datenschutzbeauftragten habe ich nicht benannt; dazu bin ich nicht
            verpflichtet.
          </p>
        </Section>

        <Section title="Hosting und Server-Logdaten">
          <p>
            Diese Website wird von der Vercel Inc., 440 N Barranca Ave #4133,
            Covina, CA 91723, USA, gehostet und über deren weltweites Netzwerk
            ausgeliefert. Bei jedem Aufruf verarbeitet Vercel technisch
            notwendige Daten: Ihre IP-Adresse, Datum und Uhrzeit, die
            aufgerufene Adresse, die übertragene Datenmenge, die zuvor besuchte
            Seite (Referrer) sowie Browser und Betriebssystem. Ohne diese Daten
            kann die Website weder ausgeliefert noch vor Angriffen geschützt
            werden. Die Verbindung ist per HTTPS verschlüsselt.
          </p>
          <p>
            Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO; mein berechtigtes
            Interesse liegt in einer sicheren und stabilen Bereitstellung der
            Website. Dabei können Daten in die USA übermittelt werden. Vercel
            ist unter dem EU-U.S. Data Privacy Framework zertifiziert; die
            Übermittlung stützt sich auf den Angemessenheitsbeschluss der
            EU-Kommission (Art. 45 DSGVO). Vercel speichert die Logdaten nur
            kurzzeitig; ich führe sie nicht mit anderen Daten zusammen. Mehr
            dazu in der{" "}
            <ExternalLink href="https://vercel.com/legal/privacy-notice">
              Datenschutzerklärung von Vercel
            </ExternalLink>
            .
          </p>
        </Section>

        <Section title="Sprachauswahl">
          <p>
            Beim ersten Besuch wählt die Website die Sprache nach dem Land, aus
            dem Sie zugreifen: Besucher aus Europa sehen Deutsch, alle anderen
            Englisch. Das Land leitet Vercel aus Ihrer IP-Adresse ab. Die
            Website liest nur diesen Ländercode, um die passende Sprachversion
            anzuzeigen, und speichert ihn nicht. Rechtsgrundlage ist Art. 6
            Abs. 1 lit. f DSGVO; mein berechtigtes Interesse ist, Inhalte in
            einer passenden Sprache anzubieten.
          </p>
          <p>
            Wählen Sie die Sprache selbst über den Umschalter EN/DE, merkt sich
            die Website das im Cookie <Code>site-locale</Code> (Inhalt{" "}
            <Code>de</Code> oder <Code>en</Code>, Laufzeit ein Jahr). Es
            enthält keine Kennung und ist für die von Ihnen gewünschte Funktion
            unbedingt erforderlich (§ 25 Abs. 2 Nr. 2 TDDDG).
          </p>
        </Section>

        <Section title="Speicherung in Ihrem Browser">
          <p>
            Einige Funktionen speichern Einstellungen im lokalen Speicher
            (Local Storage) Ihres Browsers. Diese Daten bleiben auf Ihrem Gerät
            und werden nicht an mich übermittelt:
          </p>
          <List>
            <li>helles oder dunkles Design</li>
            <li>Ihre Entscheidung zu Google Analytics</li>
            <li>zuletzt gesuchte Begriffe der Seitensuche</li>
            <li>Ihre Markierungen in Texten und Lektionen</li>
            <li>
              Lernfortschritt, Übungsergebnisse und Wiederholungsplan in den
              Guides
            </li>
          </List>
          <p>
            Wer nicht öffentliche Guides mit einem Zugangscode freischaltet,
            erhält zusätzlich das Cookie <Code>__learn_private_access</Code>{" "}
            mit einem signierten Zugangsnachweis (Laufzeit bis zu 30 Tage).
          </p>
          <p>
            Rechtsgrundlage ist § 25 Abs. 2 Nr. 2 TDDDG: Die Speicherung ist
            für die jeweils von Ihnen genutzte Funktion unbedingt erforderlich.
            Sie können diese Daten jederzeit über die Einstellungen Ihres
            Browsers löschen.
          </p>
        </Section>

        <Section title="Google Analytics">
          <p>
            Mit Ihrer Einwilligung nutze ich Google Analytics 4, einen Dienst
            der Google Ireland Limited, Gordon House, Barrow Street, Dublin 4,
            Irland („Google“). So sehe ich, welche Seiten gelesen werden, wie
            Besucher auf die Website kommen und wie lange sie bleiben. Dafür
            setzt Google die Cookies <Code>_ga</Code> und{" "}
            <Code>_ga_&lt;ID&gt;</Code> (Laufzeit bis zu zwei Jahre) und
            verarbeitet Nutzungsdaten wie aufgerufene Seiten, Verweildauer,
            Herkunftsseite, Gerätetyp, Browser, Bildschirmgröße und einen
            ungefähren Standort. Die IP-Adresse wird nach Angaben von Google
            nur zur Bestimmung des ungefähren Standorts genutzt und nicht
            gespeichert.
          </p>
          <p>
            Google Analytics wird erst geladen, wenn Sie im Hinweis
            „Zustimmen“ wählen. Rechtsgrundlage ist Ihre Einwilligung (Art. 6
            Abs. 1 lit. a DSGVO, § 25 Abs. 1 TDDDG). Sie können sie jederzeit
            mit Wirkung für die Zukunft widerrufen, über die{" "}
            <SettingsLink label="Datenschutz-Einstellungen" /> hier oder am Ende
            jeder Seite. Dann endet die Messung sofort, und die Google-Cookies
            werden gelöscht.
          </p>
          <p>
            Google kann Daten an die Google LLC in den USA übermitteln. Google
            ist unter dem EU-U.S. Data Privacy Framework zertifiziert; die
            Übermittlung stützt sich auf den Angemessenheitsbeschluss der
            EU-Kommission (Art. 45 DSGVO). Die Analysedaten werden nach{" "}
            {legal.analytics.retention.de} automatisch gelöscht. Mehr dazu in
            der{" "}
            <ExternalLink href="https://policies.google.com/privacy?hl=de">
              Datenschutzerklärung von Google
            </ExternalLink>
            .
          </p>
        </Section>

        <Section title="Kontakt per E-Mail">
          <p>
            Wenn Sie mir schreiben, verarbeite ich Ihre E-Mail-Adresse und den
            Inhalt Ihrer Nachricht, um Ihre Anfrage zu beantworten.
            Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO, wenn es um eine
            mögliche Zusammenarbeit geht, sonst Art. 6 Abs. 1 lit. f DSGVO.
            Mein Postfach wird von Google (Gmail) betrieben. Ich lösche
            Nachrichten, sobald sie erledigt sind und keine gesetzlichen
            Aufbewahrungspflichten entgegenstehen.
          </p>
        </Section>

        <Section title="Aussprachetraining und Sprachausgabe">
          <p>
            Der Deutsch-Guide bietet Ausspracheübungen und vorgelesene Wörter.
            Dafür nutzt die Website die Spracherkennung und Sprachausgabe Ihres
            Browsers (Web Speech API). Die Spracherkennung startet erst, wenn
            Sie das Mikrofon antippen und den Zugriff in Ihrem Browser
            erlauben. Je nach Browser wertet der Browserhersteller die Aufnahme
            auf seinen Servern aus, in Google Chrome zum Beispiel Google. Das
            geschieht durch Ihren Browser: Ich erhalte weder Audio noch den
            erkannten Text, und nichts davon wird gespeichert.
          </p>
        </Section>

        <Section title="Schriften, Logos und Links">
          <p>
            Schriftarten und Logos werden von dieser Website selbst
            ausgeliefert; es besteht keine Verbindung zu Google Fonts oder
            anderen Bild- und Schriftdiensten. Links zu anderen Websites, etwa
            zu GitHub, sind gewöhnliche Links: Erst wenn Sie ihnen folgen,
            werden Daten an den jeweiligen Anbieter übertragen, und dann gilt
            dessen Datenschutzerklärung.
          </p>
        </Section>

        <Section title="Ihre Rechte">
          <p>Sie haben das Recht auf</p>
          <List>
            <li>Auskunft über Ihre Daten (Art. 15 DSGVO),</li>
            <li>Berichtigung (Art. 16 DSGVO),</li>
            <li>Löschung (Art. 17 DSGVO),</li>
            <li>Einschränkung der Verarbeitung (Art. 18 DSGVO),</li>
            <li>Datenübertragbarkeit (Art. 20 DSGVO),</li>
            <li>
              Widerruf einer Einwilligung mit Wirkung für die Zukunft (Art. 7
              Abs. 3 DSGVO).
            </li>
          </List>
          <p>
            <strong>Widerspruchsrecht:</strong> Verarbeitungen auf Grundlage
            von Art. 6 Abs. 1 lit. f DSGVO können Sie aus Gründen, die sich aus
            Ihrer besonderen Situation ergeben, jederzeit widersprechen (Art.
            21 DSGVO).
          </p>
          <p>
            Für alle Anliegen genügt eine E-Mail an{" "}
            <a href={`mailto:${legal.email}`} className="link text-ink">
              {legal.email}
            </a>
            .
          </p>
          <p>
            Außerdem können Sie sich bei einer Datenschutz-Aufsichtsbehörde
            beschweren (Art. 77 DSGVO). Für mich zuständig ist die{" "}
            {authority.name}, {authority.street}, {authority.city} (
            <ExternalLink href={authority.url}>ldi.nrw.de</ExternalLink>).
          </p>
        </Section>

        <Section title="Pflicht zur Bereitstellung und automatisierte Entscheidungen">
          <p>
            Sie sind nicht verpflichtet, personenbezogene Daten
            bereitzustellen; ohne die technisch notwendigen Verbindungsdaten
            lässt sich die Website allerdings nicht aufrufen. Eine
            automatisierte Entscheidungsfindung einschließlich Profiling (Art.
            22 DSGVO) findet nicht statt.
          </p>
        </Section>

        <p>
          Ich passe diese Erklärung an, wenn sich die Website oder die
          Rechtslage ändert. Es gilt die jeweils hier veröffentlichte Fassung.
        </p>
      </Shell>
    );
  }

  return (
    <Shell
      kicker="Legal"
      title="Privacy policy"
      updated={`Last updated ${updated}`}
      note={
        <>
          This English version is a courtesy translation; the{" "}
          <Link href={localizePath("/privacy", "de")} className="link text-ink" hrefLang="de">
            German version
          </Link>{" "}
          is legally binding.
        </>
      }
    >
      <Section title="At a glance">
        <List>
          <li>There are no user accounts, no comments, and no forms.</li>
          <li>
            The site is hosted by Vercel, which processes the connection data
            needed to deliver it.
          </li>
          <li>
            <strong>Google Analytics only runs with your consent.</strong>{" "}
            Without it, nothing from Google is loaded.
          </li>
          <li>
            Settings such as theme, language, and learning progress stay in
            your browser.
          </li>
          <li>
            Fonts and logos are served by this site itself; no third-party
            content loads without your consent.
          </li>
        </List>
      </Section>

      <Section title="Controller">
        <p className="text-ink">{legal.name}</p>
        <ContactLines locale="en" />
        <p>
          The postal address is given in the{" "}
          <Link href="/imprint" className="link text-ink">
            imprint
          </Link>
          .
        </p>
        <p>
          I run this site as a private individual. I have not appointed a data
          protection officer and am not required to.
        </p>
      </Section>

      <Section title="Hosting and server logs">
        <p>
          This site is hosted by Vercel Inc., 440 N Barranca Ave #4133, Covina,
          CA 91723, USA, and delivered through its global network. On every
          request Vercel processes the data needed to serve it: your IP
          address, date and time, the requested address, the amount of data
          transferred, the referring page, and your browser and operating
          system. Without this data the site could not be delivered or
          protected against attacks. Connections are encrypted with HTTPS.
        </p>
        <p>
          The legal basis is Art. 6(1)(f) GDPR; my legitimate interest is
          serving the site securely and reliably. Data may be transferred to
          the USA. Vercel is certified under the EU-U.S. Data Privacy
          Framework, and transfers rely on the European Commission&rsquo;s
          adequacy decision (Art. 45 GDPR). Vercel keeps log data only briefly,
          and I do not combine it with other data. See{" "}
          <ExternalLink href="https://vercel.com/legal/privacy-notice">
            Vercel&rsquo;s privacy policy
          </ExternalLink>
          .
        </p>
      </Section>

      <Section title="Language selection">
        <p>
          On your first visit the site picks a language from the country you
          visit from: visitors from Europe see German, everyone else English.
          Vercel derives the country from your IP address; the site reads only
          that country code to show the right version and does not store it.
          The legal basis is Art. 6(1)(f) GDPR; my legitimate interest is
          offering content in a suitable language.
        </p>
        <p>
          If you choose a language yourself with the EN/DE switch, the site
          remembers it in the cookie <Code>site-locale</Code> (value{" "}
          <Code>de</Code> or <Code>en</Code>, kept for one year). It contains
          no identifier and is strictly necessary for the function you asked
          for (§ 25(2) no. 2 TDDDG).
        </p>
      </Section>

      <Section title="Storage in your browser">
        <p>
          Some features keep settings in your browser&rsquo;s local storage.
          This data stays on your device and is never sent to me:
        </p>
        <List>
          <li>light or dark theme</li>
          <li>your Google Analytics choice</li>
          <li>recent searches in the site search</li>
          <li>your highlights in essays and lessons</li>
          <li>learning progress, exercise results, and review schedule in the guides</li>
        </List>
        <p>
          Readers who unlock non-public guides with an access code also get
          the cookie <Code>__learn_private_access</Code>, holding a signed
          access token (kept for up to 30 days).
        </p>
        <p>
          The legal basis is § 25(2) no. 2 TDDDG: the storage is strictly
          necessary for the feature you use. You can delete this data at any
          time in your browser settings.
        </p>
      </Section>

      <Section title="Google Analytics">
        <p>
          With your consent I use Google Analytics 4, a service of Google
          Ireland Limited, Gordon House, Barrow Street, Dublin 4, Ireland
          (&ldquo;Google&rdquo;), to see which pages are read, how visitors
          find the site, and how long they stay. Google sets the cookies{" "}
          <Code>_ga</Code> and <Code>_ga_&lt;ID&gt;</Code> (kept for up to two
          years) and processes usage data such as pages viewed, time on page,
          referring page, device type, browser, screen size, and approximate
          location. According to Google, your IP address is used only to
          determine that approximate location and is not stored.
        </p>
        <p>
          Google Analytics loads only after you choose &ldquo;Accept&rdquo; in
          the notice. The legal basis is your consent (Art. 6(1)(a) GDPR,
          § 25(1) TDDDG). You can withdraw it at any time with effect for the
          future in the <SettingsLink label="privacy settings" />, here or at
          the bottom of every page. Measurement then stops immediately and the
          Google cookies are deleted.
        </p>
        <p>
          Google may transfer data to Google LLC in the USA. Google is
          certified under the EU-U.S. Data Privacy Framework, and transfers
          rely on the European Commission&rsquo;s adequacy decision (Art. 45
          GDPR). Analytics data is deleted automatically after{" "}
          {legal.analytics.retention.en}. See{" "}
          <ExternalLink href="https://policies.google.com/privacy?hl=en">
            Google&rsquo;s privacy policy
          </ExternalLink>
          .
        </p>
      </Section>

      <Section title="Contact by email">
        <p>
          If you write to me, I process your email address and the content of
          your message to answer it. The legal basis is Art. 6(1)(b) GDPR when
          it concerns possible work together, otherwise Art. 6(1)(f) GDPR. My
          mailbox is provided by Google (Gmail). I delete messages once they
          are dealt with, unless the law requires me to keep them.
        </p>
      </Section>

      <Section title="Pronunciation practice and speech output">
        <p>
          The German guide offers pronunciation practice and words read aloud,
          using your browser&rsquo;s speech recognition and speech synthesis
          (Web Speech API). Recognition starts only when you tap the
          microphone and allow access in your browser. Depending on the
          browser, its maker may process the recording on its servers; in
          Google Chrome, for example, Google does. This happens in your
          browser: I receive neither audio nor the recognized text, and nothing
          is stored.
        </p>
      </Section>

      <Section title="Fonts, logos, and links">
        <p>
          Fonts and logos are served by this site itself; there is no
          connection to Google Fonts or other image or font services. Links to
          other websites, such as GitHub, are ordinary links: data reaches
          those providers only when you follow them, and their privacy
          policies then apply.
        </p>
      </Section>

      <Section title="Your rights">
        <p>You have the right to</p>
        <List>
          <li>access your data (Art. 15 GDPR),</li>
          <li>rectification (Art. 16 GDPR),</li>
          <li>erasure (Art. 17 GDPR),</li>
          <li>restriction of processing (Art. 18 GDPR),</li>
          <li>data portability (Art. 20 GDPR),</li>
          <li>
            withdraw consent with effect for the future (Art. 7(3) GDPR).
          </li>
        </List>
        <p>
          <strong>Right to object:</strong> you may object at any time, on
          grounds relating to your particular situation, to processing based
          on Art. 6(1)(f) GDPR (Art. 21 GDPR).
        </p>
        <p>
          An email to{" "}
          <a href={`mailto:${legal.email}`} className="link text-ink">
            {legal.email}
          </a>{" "}
          is enough for any request.
        </p>
        <p>
          You may also lodge a complaint with a data protection supervisory
          authority (Art. 77 GDPR). The authority responsible for me is the{" "}
          {authority.name}, {authority.street}, {authority.city} (
          <ExternalLink href={authority.url}>ldi.nrw.de</ExternalLink>).
        </p>
      </Section>

      <Section title="No obligation, no automated decisions">
        <p>
          You are not obliged to provide personal data, although the site
          cannot be reached without the connection data described above. No
          automated decision-making, including profiling (Art. 22 GDPR), takes
          place.
        </p>
      </Section>

      <p>
        I update this policy when the site or the law changes. The version
        published here applies.
      </p>
    </Shell>
  );
}
