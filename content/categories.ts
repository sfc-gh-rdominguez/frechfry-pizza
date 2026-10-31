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
  {
    slug: "transformation",
    title: "Transformation",
    blurb: "Deriving tables from other tables: dynamic tables, materialized views, and refresh schedules.",
    icon: "Workflow",
    order: 3,
  },
  {
    slug: "storage",
    title: "Storage",
    blurb: "How table data is laid out, retained, and replicated.",
    icon: "HardDrive",
    order: 4,
  },
];
