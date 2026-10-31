import type { Category } from "@/lib/content/schema";

export const categories: Category[] = [
  {
    slug: "interactive-analytics",
    title: "Interactive Analytics",
    blurb: "Low-latency, high-concurrency queries with interactive tables and interactive warehouses, and the ingestion paths that keep them current.",
    icon: "Zap",
    order: 1,
  },
  {
    slug: "ingestion",
    title: "Ingestion",
    blurb: "Loading data into Snowflake in batches, as streams, and as change data capture.",
    icon: "ArrowDownToLine",
    order: 2,
  },
];
