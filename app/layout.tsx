import type React from "react"
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: {
    default: "Deepak Kumar Khatri - Software Engineer & Full Stack Developer",
    template: "%s | Deepak Kumar Khatri",
  },
  description:
    "Experienced Software Engineer specializing in React, Next.js, Node.js, and modern web technologies. 5+ years building scalable applications. Available for freelance projects and full-time opportunities.",
  keywords: [
    "Software Engineer",
    "Full Stack Developer",
    "React Developer",
    "Next.js Developer",
    "Node.js Developer",
    "JavaScript Developer",
    "TypeScript Developer",
    "Frontend Developer",
    "Backend Developer",
    "Web Developer",
    "Deepak Kumar Khatri",
    "Pakistan Developer",
    "Remote Developer",
    "Freelance Developer",
    "MERN Stack",
    "MongoDB",
    "Express.js",
    "React.js",
    "Node.js",
    "AWS",
    "Docker",
    "PostgreSQL",
    "GraphQL",
    "REST API",
    "Responsive Design",
    "Mobile First",
    "SEO Optimization",
    "Performance Optimization",
    "Agile Development",
    "Git",
    "GitHub",
    "Open Source",
    "Technical Blog Writer",
    "Medium Writer",
    "Code Mentor",
    "Team Lead",
    "Software Architecture",
    "Database Design",
    "Cloud Computing",
    "DevOps",
    "CI/CD",
    "Test Driven Development",
    "Clean Code",
    "Code Review",
    "Scrum Master",
    "Project Management",
  ],
  authors: [{ name: "Deepak Kumar Khatri", url: "https://github.com/DeepakKumarKhatri" }],
  creator: "Deepak Kumar Khatri",
  publisher: "Deepak Kumar Khatri",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL("https://deepakkumarkhatri.dev"),
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://deepakkumarkhatri.dev",
    title: "Deepak Kumar Khatri - Software Engineer & Full Stack Developer",
    description:
      "Experienced Software Engineer specializing in React, Next.js, Node.js, and modern web technologies. 5+ years building scalable applications.",
    siteName: "Deepak Kumar Khatri Portfolio",
    images: [
      {
        url: "/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "Deepak Kumar Khatri - Software Engineer Portfolio",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Deepak Kumar Khatri - Software Engineer & Full Stack Developer",
    description:
      "Experienced Software Engineer specializing in React, Next.js, Node.js, and modern web technologies. 5+ years building scalable applications.",
    creator: "@DeepKumarKhatri",
    images: ["/og-image.jpg"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  verification: {
    google: "your-google-verification-code",
    yandex: "your-yandex-verification-code",
    yahoo: "your-yahoo-verification-code",
  },
  category: "technology",
  classification: "Software Development Portfolio",
  referrer: "origin-when-cross-origin",
    generator: 'v0.app'
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Additional SEO meta tags */}
        <meta name="theme-color" content="#f97316" />
        <meta name="color-scheme" content="light dark" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="Deepak Kumar Khatri" />

        {/* Favicon */}
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/manifest.json" />

        {/* Preconnect to external domains */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://github.com" />
        <link rel="preconnect" href="https://linkedin.com" />

        {/* DNS prefetch for performance */}
        <link rel="dns-prefetch" href="https://avatars.githubusercontent.com" />
        <link rel="dns-prefetch" href="https://medium.com" />

        {/* Structured Data - JSON-LD */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Person",
              name: "Deepak Kumar Khatri",
              jobTitle: "Software Engineer",
              description:
                "Experienced Software Engineer specializing in React, Next.js, Node.js, and modern web technologies",
              url: "https://deepakkumarkhatri.dev",
              image: "https://avatars.githubusercontent.com/u/86526696?v=4",
              email: "khatrideepak112@gmail.com",
              telephone: "+92 333 3760281",
              address: {
                "@type": "PostalAddress",
                addressCountry: "Pakistan",
              },
              sameAs: [
                "https://github.com/DeepakKumarKhatri",
                "https://www.linkedin.com/in/deepakkumarkhatri/",
                "https://x.com/DeepKumarKhatri",
                "https://medium.com/@devdeepakkumar",
              ],
              knowsAbout: [
                "JavaScript",
                "TypeScript",
                "React",
                "Next.js",
                "Node.js",
                "MongoDB",
                "PostgreSQL",
                "AWS",
                "Docker",
                "GraphQL",
                "REST API",
                "Full Stack Development",
                "Software Architecture",
                "Database Design",
                "DevOps",
                "Agile Development",
              ],
              alumniOf: {
                "@type": "Organization",
                name: "Software Engineering",
              },
              worksFor: {
                "@type": "Organization",
                name: "Freelance",
              },
              hasOccupation: {
                "@type": "Occupation",
                name: "Software Engineer",
                occupationLocation: {
                  "@type": "Country",
                  name: "Pakistan",
                },
                skills: [
                  "React Development",
                  "Node.js Development",
                  "Full Stack Development",
                  "Database Design",
                  "API Development",
                  "Cloud Computing",
                  "DevOps",
                ],
              },
            }),
          }}
        />

        {/* Organization Schema */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "ProfessionalService",
              name: "Deepak Kumar Khatri - Software Development Services",
              description:
                "Professional software development services specializing in web applications, mobile apps, and cloud solutions",
              url: "https://deepakkumarkhatri.dev",
              telephone: "+92 333 3760281",
              email: "khatrideepak112@gmail.com",
              address: {
                "@type": "PostalAddress",
                addressCountry: "Pakistan",
              },
              geo: {
                "@type": "GeoCoordinates",
                latitude: "30.3753",
                longitude: "69.3451",
              },
              openingHours: "Mo-Fr 09:00-18:00",
              priceRange: "$$",
              serviceType: "Software Development",
              areaServed: "Worldwide",
              hasOfferCatalog: {
                "@type": "OfferCatalog",
                name: "Software Development Services",
                itemListElement: [
                  {
                    "@type": "Offer",
                    itemOffered: {
                      "@type": "Service",
                      name: "Web Application Development",
                      description: "Custom web applications using React, Next.js, and modern technologies",
                    },
                  },
                  {
                    "@type": "Offer",
                    itemOffered: {
                      "@type": "Service",
                      name: "API Development",
                      description: "RESTful and GraphQL API development with Node.js",
                    },
                  },
                  {
                    "@type": "Offer",
                    itemOffered: {
                      "@type": "Service",
                      name: "Database Design",
                      description: "Scalable database architecture and optimization",
                    },
                  },
                ],
              },
            }),
          }}
        />
      </head>
      <body className={inter.className}>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  )
}
