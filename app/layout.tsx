import type { Metadata, Viewport } from "next";
import { Hanken_Grotesk, JetBrains_Mono } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { absoluteUrl, site } from "@/lib/site";
import { ThemeScript } from "@/components/theme-script";
import { getDictionary } from "@/lib/i18n/dictionary";
import { JsonLd } from "@/components/json-ld";
import {
  agentMarkdownSchema,
  graph,
  llmsTxtSchema,
  personSchema,
  websiteSchema,
} from "@/lib/structured-data";

// One readable sans does the work for both headings and body; JetBrains Mono
// stays for the technical register (labels, dates, code).
const hanken = Hanken_Grotesk({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-hanken",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-jetbrains",
});

const defaultTitle = `${site.name} · ${getDictionary("en").meta.title}`;

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: defaultTitle,
    template: `%s · ${site.name}`,
  },
  description: site.description,
  applicationName: site.name,
  authors: [{ name: site.author.name, url: site.url }],
  creator: site.author.name,
  publisher: site.author.name,
  keywords: [
    site.author.name,
    ...site.aliases,
    "Deepak Khatri software engineer",
    "Deepak Kumar Khatri portfolio",
    "Deepak Kumar Khatri COMSATS",
    "Deepak Kumar Khatri Siegen",
    "Deepak Khatri Germany",
    "Deepak Khatri University of Siegen",
    "Deepak Khatri Pakistan",
    "Deepak COMSATS Islamabad",
    "COMSATS University Islamabad",
    "COMSATS ISB",
    "University of Siegen",
    "Universität Siegen",
    "software engineer Siegen",
    "software engineer Germany",
    "software engineer NRW",
    "full-stack developer Germany",
    "AI engineer Germany",
    "Softwareentwickler Siegen",
    "Pakistan software engineer",
    "Islamabad software engineer",
    "software engineer",
    "full-stack developer",
    "AI engineer",
    "Next.js",
    "React",
    "Node.js",
    "LangChain",
    "RAG",
    "system design",
    "Siegen",
    "North Rhine-Westphalia",
    "Germany",
    "Islamabad",
    "Pakistan",
  ],
  category: "technology",
  alternates: {
    canonical: "/",
    types: {
      "application/rss+xml": [
        { url: "/feed.xml", title: `${site.name} RSS` },
      ],
      "text/markdown": [
        { url: "/agent.md", title: `${site.name} agent-readable profile` },
      ],
      "text/plain": [{ url: "/llms.txt", title: `${site.name} llms.txt` }],
    },
  },
  openGraph: {
    type: "website",
    siteName: site.name,
    title: defaultTitle,
    description: site.description,
    url: site.url,
    locale: site.locale,
  },
  twitter: {
    card: "summary_large_image",
    title: site.name,
    description: site.description,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  other: {
    "ai-agent-profile": absoluteUrl("/agent.md"),
    "llms-txt": absoluteUrl("/llms.txt"),
  },
};

export const viewport: Viewport = {
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#faf9f5" },
    { media: "(prefers-color-scheme: dark)", color: "#1a1916" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang={site.lang}
      suppressHydrationWarning
      className={`${hanken.variable} ${jetbrainsMono.variable}`}
    >
      {/* Browser extensions such as Grammarly may add body attributes before React hydrates. */}
      <body suppressHydrationWarning className="flex min-h-dvh flex-col">
        <ThemeScript />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:border focus:border-line-strong focus:bg-paper focus:px-4 focus:py-2 focus:text-sm focus:text-ink"
        >
          Skip to content
        </a>
        {children}
        <JsonLd
          data={graph(
            websiteSchema(),
            personSchema(),
            agentMarkdownSchema(),
            llmsTxtSchema()
          )}
        />
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-4RCDBFYZDB"
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());

            gtag('config', 'G-4RCDBFYZDB');
          `}
        </Script>
      </body>
    </html>
  );
}
