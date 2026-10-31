import type { Topic } from "@/lib/content/schema";

export const meta = {
  slug: "interactive-tables",
  title: "Interactive tables",
  category: "interactive-analytics",
  order: 2,
  prereqs: ["what-interactive-is-for", "micro-partitions-pruning"],
  concepts: ["interactive-tables", "micro-partitions", "storage-lifecycle-policies"],
  summary:
    "How an interactive table is created with a required clustering key, how that key determines pruning, which operations the table type does not support, and how rows are retained with storage lifecycle policies.",
  level: "intro",
  minutes: 7,
  preview: [],
  grounded: [
    { title: "Snowflake interactive analytics", url: "https://docs.snowflake.com/en/user-guide/interactive", read: "2026-10-30" },
    { title: "CREATE INTERACTIVE TABLE", url: "https://docs.snowflake.com/en/sql-reference/sql/create-interactive-table", read: "2026-10-30" },
    { title: "Performance for Snowflake interactive analytics", url: "https://docs.snowflake.com/en/user-guide/interactive-performance", read: "2026-10-30" },
    { title: "Micro-partitions and data clustering", url: "https://docs.snowflake.com/en/user-guide/tables-clustering-micropartitions", read: "2026-10-30" },
    { title: "CREATE MATERIALIZED VIEW", url: "https://docs.snowflake.com/en/sql-reference/sql/create-materialized-view", read: "2026-10-30" },
    { title: "Storage lifecycle policies", url: "https://docs.snowflake.com/en/user-guide/storage-management/storage-lifecycle-policies", read: "2026-10-30" },
  ],
} satisfies Topic;
