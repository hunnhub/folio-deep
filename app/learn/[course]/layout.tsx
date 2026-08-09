import type { ReactNode } from "react";

// Everything below a course may depend on the request-scoped private-access
// cookie. Never put an authorized response into the shared full-route cache.
export const dynamic = "force-dynamic";

export default function CourseAccessBoundary({
  children,
}: {
  children: ReactNode;
}) {
  return children;
}
