import type { Topic } from "@/lib/content/schema";

export const meta = {
  slug: "interactive-materialized-views",
  title: "Interactive materialized views",
  category: "interactive-analytics",
  order: 7,
  prereqs: ["interactive-tables", "interactive-warehouses"],
  concepts: ["materialized-views", "interactive-tables"],
  summary:
    "How an interactive materialized view stores pre-aggregated results of an interactive table, why both the view and its base table are added to the warehouse, and which definitions are not allowed.",
  level: "intro",
  minutes: 5,
  preview: [],
  grounded: [
    { title: "Interactive tables and warehouses", url: "https://docs.snowflake.com/en/user-guide/interactive", read: "2026-10-30" },
    { title: "CREATE MATERIALIZED VIEW", url: "https://docs.snowflake.com/en/sql-reference/sql/create-materialized-view", read: "2026-10-30" },
    { title: "ALTER WAREHOUSE", url: "https://docs.snowflake.com/en/sql-reference/sql/alter-warehouse", read: "2026-10-30" },
    { title: "Performance for Snowflake interactive analytics", url: "https://docs.snowflake.com/en/user-guide/interactive-performance", read: "2026-10-30" },
  ],
} satisfies Topic;
