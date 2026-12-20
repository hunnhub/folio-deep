import { buildSearchIndex } from "@/lib/search-index";

export const dynamic = "force-static";

export async function GET() {
  return Response.json(
    { docs: buildSearchIndex() },
    {
      headers: {
        "Cache-Control": "public, max-age=300, s-maxage=3600",
      },
    }
  );
}
