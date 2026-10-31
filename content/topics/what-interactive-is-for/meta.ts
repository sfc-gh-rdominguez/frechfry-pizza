import type { Topic } from "@/lib/content/schema";

export const meta = {
  slug: "what-interactive-is-for",
  title: "What interactive analytics is for",
  category: "interactive-analytics",
  order: 1,
  prereqs: ["life-of-a-query"],
  concepts: ["interactive-tables", "interactive-warehouses", "query-design"],
  summary:
    "The workload interactive analytics is designed for, the warehouse and table types that make it up, and the kinds of queries that fall outside it.",
  level: "intro",
  minutes: 5,
  preview: [],
  grounded: [
    { title: "Snowflake interactive analytics", url: "https://docs.snowflake.com/en/user-guide/interactive", read: "2026-10-30" },
    { title: "Performance for Snowflake interactive analytics", url: "https://docs.snowflake.com/en/user-guide/interactive-performance", read: "2026-10-30" },
    { title: "Micro-partitions and data clustering", url: "https://docs.snowflake.com/en/user-guide/tables-clustering-micropartitions", read: "2026-10-30" },
  ],
} satisfies Topic;
