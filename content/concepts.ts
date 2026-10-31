import type { Concept } from "@/lib/content/schema";

export const concepts: Concept[] = [
  {
    slug: "streaming",
    title: "Streaming",
    category: "ingestion",
    blurb: "Ingesting rows continuously as they are produced, rather than loading files on a schedule.",
  },
  {
    slug: "cdc",
    title: "Change data capture",
    category: "ingestion",
    blurb: "Recording each change to a row as a new version, and reading the current version by key.",
  },
  {
    slug: "snowpipe-streaming",
    title: "Snowpipe Streaming",
    category: "ingestion",
    blurb: "Row-level ingestion through channels, without staging files.",
  },
  {
    slug: "interactive-tables",
    title: "Interactive tables",
    category: "interactive-analytics",
    blurb: "Tables optimized for low-latency, selective queries. A CLUSTER BY clause is required.",
  },
  {
    slug: "interactive-warehouses",
    title: "Interactive warehouses",
    category: "interactive-analytics",
    blurb: "Warehouses that serve queries on interactive tables, with a fixed 5-second statement timeout.",
  },
  {
    slug: "dedup",
    title: "Deduplication",
    category: "interactive-analytics",
    blurb: "Reducing repeated deliveries of the same record to a single row.",
  },
];
