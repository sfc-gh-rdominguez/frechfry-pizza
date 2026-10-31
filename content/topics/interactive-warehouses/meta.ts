import type { Topic } from "@/lib/content/schema";

export const meta = {
  slug: "interactive-warehouses",
  title: "Interactive warehouses",
  category: "interactive-analytics",
  order: 3,
  prereqs: ["interactive-tables", "virtual-warehouses"],
  concepts: ["interactive-warehouses", "cache-warming", "fallback-warehouse"],
  summary:
    "How an interactive warehouse is created and given tables to cache, how the 5-second statement timeout and fallback warehouse work, what suspending and resuming does to the cache, and which statements the warehouse does not accept.",
  level: "intro",
  minutes: 7,
  preview: [],
  grounded: [
    { title: "Snowflake interactive analytics", url: "https://docs.snowflake.com/en/user-guide/interactive", read: "2026-10-30" },
    { title: "CREATE INTERACTIVE WAREHOUSE", url: "https://docs.snowflake.com/en/sql-reference/sql/create-interactive-warehouse", read: "2026-10-30" },
    { title: "ALTER WAREHOUSE", url: "https://docs.snowflake.com/en/sql-reference/sql/alter-warehouse", read: "2026-10-30" },
    { title: "Performance for Snowflake interactive analytics", url: "https://docs.snowflake.com/en/user-guide/interactive-performance", read: "2026-10-30" },
  ],
} satisfies Topic;
