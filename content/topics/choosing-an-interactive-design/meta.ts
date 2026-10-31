import type { Topic } from "@/lib/content/schema";

export const meta = {
  slug: "choosing-an-interactive-design",
  title: "Choosing a design",
  category: "interactive-analytics",
  order: 12,
  prereqs: ["kafka-streaming-cdc", "interactive-cost-model"],
  concepts: ["zero-copy", "interactive-tables", "dedup", "interactive-billing"],
  summary:
    "A review of the choices in an interactive analytics design (table type, ingestion path, read semantics, pre-aggregation, and warehouse configuration) and how they combine for one synthetic workload.",
  level: "intermediate",
  minutes: 9,
  preview: ["Interactive streaming", "Interactive CDC"],
  grounded: [
    { title: "Interactive tables and warehouses", url: "https://docs.snowflake.com/en/user-guide/interactive", read: "2026-10-30" },
    { title: "CDC for interactive tables (preview)", url: "https://docs.snowflake.com/en/LIMITEDACCESS/interactive-cdc", read: "2026-10-30" },
    { title: "Streaming into interactive tables (preview)", url: "https://docs.snowflake.com/en/LIMITEDACCESS/interactive-streaming", read: "2026-10-30" },
    { title: "CREATE MATERIALIZED VIEW", url: "https://docs.snowflake.com/en/sql-reference/sql/create-materialized-view", read: "2026-10-30" },
    { title: "CREATE INTERACTIVE WAREHOUSE", url: "https://docs.snowflake.com/en/sql-reference/sql/create-interactive-warehouse", read: "2026-10-30" },
  ],
} satisfies Topic;
