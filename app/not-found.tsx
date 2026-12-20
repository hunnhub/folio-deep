import "./folio.css";
import { FolioShell } from "@/components/folio/folio-shell";
import { NotFoundView } from "@/components/views/not-found-view";

/**
 * The global 404 sits directly under the bare root layout, so it brings the
 * site chrome along itself. Misses inside /learn render the guides 404 in
 * `app/learn/not-found.tsx`, and misses under /de the German one in
 * `app/de/not-found.tsx`.
 */
export default function NotFound() {
  return (
    <FolioShell>
      <NotFoundView locale="en" />
    </FolioShell>
  );
}
