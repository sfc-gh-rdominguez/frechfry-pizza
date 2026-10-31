import type { Topic } from "@/lib/content/schema";

export const meta = {
  slug: "auto-refresh-interactive-tables",
  title: "Auto-refresh interactive tables",
  category: "interactive-analytics",
  order: 4,
  prereqs: ["interactive-tables"],
  concepts: ["interactive-tables", "target-lag", "dynamic-tables"],
  summary:
    "How TARGET_LAG turns an interactive table into one that a standard warehouse keeps refreshed from its source, why DML belongs on the source table, and how this compares with streaming ingestion.",
  level: "intro",
  minutes: 6,
  preview: [],
  grounded: [
    { title: "Interactive tables and warehouses", url: "https://docs.snowflake.com/en/user-guide/interactive", read: "2026-10-30" },
    { title: "CREATE INTERACTIVE TABLE", url: "https://docs.snowflake.com/en/sql-reference/sql/create-interactive-table", read: "2026-10-30" },
    { title: "Set the target lag for a dynamic table", url: "https://docs.snowflake.com/en/user-guide/dynamic-tables/target-lag", read: "2026-10-30" },
    { title: "Streaming into interactive tables (preview)", url: "https://docs.snowflake.com/en/LIMITEDACCESS/interactive-streaming", read: "2026-10-30" },
  ],
} satisfies Topic;
