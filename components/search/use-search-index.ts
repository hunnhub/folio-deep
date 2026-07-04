"use client";

import { useEffect, useState } from "react";
import { foldText, type SearchFields } from "@/lib/search-text";
import type { SearchDoc } from "@/lib/search-index";

/** A search document with its folded fields precomputed for matching. */
export type PreparedDoc = SearchDoc & { folded: SearchFields };

let cache: PreparedDoc[] | null = null;
let inflight: Promise<PreparedDoc[]> | null = null;

function prepare(docs: SearchDoc[]): PreparedDoc[] {
  return docs.map((doc) => ({
    ...doc,
    folded: {
      title: foldText(doc.title),
      context: foldText(doc.context ?? ""),
      keywords: foldText(doc.keywords ?? ""),
    },
  }));
}

function loadSearchIndex(): Promise<PreparedDoc[]> {
  if (cache) return Promise.resolve(cache);
  if (!inflight) {
    inflight = fetch("/search-index.json")
      .then((res) => {
        if (!res.ok) throw new Error(`search index: HTTP ${res.status}`);
        return res.json() as Promise<{ docs: SearchDoc[] }>;
      })
      .then(({ docs }) => {
        cache = prepare(Array.isArray(docs) ? docs : []);
        return cache;
      })
      .catch((error) => {
        // Let a failed fetch be retried on the next open.
        inflight = null;
        throw error;
      });
  }
  return inflight;
}

/** Warm the index ahead of time (hover, focus, idle) so opening feels instant. */
export function preloadSearchIndex(): void {
  loadSearchIndex().catch(() => {});
}

/** The prepared index, or null while it has not arrived yet. */
export function useSearchIndex(wanted: boolean): PreparedDoc[] | null {
  const [docs, setDocs] = useState<PreparedDoc[] | null>(cache);

  useEffect(() => {
    if (!wanted || docs) return;
    let alive = true;
    loadSearchIndex()
      .then((loaded) => {
        if (alive) setDocs(loaded);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [wanted, docs]);

  return docs;
}
