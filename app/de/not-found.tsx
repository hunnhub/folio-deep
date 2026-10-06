import { NotFoundView } from "@/components/views/not-found-view";

/**
 * Misses under /de: rendered inside the German layout, so it keeps the
 * German header and footer. Unmatched paths reach it through the catch-all
 * in `[...missing]`.
 */
export default function GermanNotFound() {
  return <NotFoundView locale="de" />;
}
