import { notFound } from "next/navigation";

/**
 * Any /de path no other route claims. Without this, Next would answer with
 * the root (English) 404; throwing here lets `app/de/not-found.tsx` answer
 * in German instead.
 */
export default function GermanMissingPage() {
  notFound();
}
