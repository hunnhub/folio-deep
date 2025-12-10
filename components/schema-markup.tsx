"use client"

interface SchemaMarkupProps {
  type: "person" | "organization" | "website" | "article" | "portfolio"
  data: any
}

export default function SchemaMarkup({ type, data }: SchemaMarkupProps) {
  const getSchema = () => {
    const baseSchema = {
      "@context": "https://schema.org",
    }

    switch (type) {
      case "person":
        return {
          ...baseSchema,
          "@type": "Person",
          ...data,
        }

      case "organization":
        return {
          ...baseSchema,
          "@type": "Organization",
          ...data,
        }

      case "website":
        return {
          ...baseSchema,
          "@type": "WebSite",
          ...data,
        }

      case "article":
        return {
          ...baseSchema,
          "@type": "Article",
          ...data,
        }

      case "portfolio":
        return {
          ...baseSchema,
          "@type": "CreativeWork",
          ...data,
        }

      default:
        return baseSchema
    }
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(getSchema()),
      }}
    />
  )
}
