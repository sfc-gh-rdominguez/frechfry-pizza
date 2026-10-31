import type { Topic } from "@/lib/content/schema";

export const meta = {
  slug: "interactive-performance",
  title: "Performance",
  category: "interactive-analytics",
  order: 9,
  prereqs: ["interactive-tables", "interactive-warehouses", "clustering"],
  concepts: ["query-design", "micro-partitions", "cache-warming"],
  summary:
    "Query and data layout practices for interactive warehouses: selective projections and filters, clustering for pruning, sizing the cache to the working set, waiting for cache warming in benchmarks, and search optimization for point lookups.",
  level: "intermediate",
  minutes: 8,
  preview: [],
  grounded: [
    { title: "Performance for Snowflake interactive analytics", url: "https://docs.snowflake.com/en/user-guide/interactive-performance", read: "2026-10-30" },
    { title: "Interactive tables and warehouses", url: "https://docs.snowflake.com/en/user-guide/interactive", read: "2026-10-30" },
    { title: "Micro-partitions and data clustering", url: "https://docs.snowflake.com/en/user-guide/tables-clustering-micropartitions", read: "2026-10-30" },
    { title: "Search optimization service", url: "https://docs.snowflake.com/en/user-guide/search-optimization-service", read: "2026-10-30" },
    { title: "Enabling search optimization", url: "https://docs.snowflake.com/en/user-guide/search-optimization/enabling", read: "2026-10-30" },
  ],
} satisfies Topic;
