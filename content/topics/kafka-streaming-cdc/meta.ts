import type { Topic } from "@/lib/content/schema";

export const meta = {
  slug: "kafka-streaming-cdc",
  title: "Kafka Streaming for CDC",
  category: "interactive-analytics",
  order: 5,
  prereqs: ["interactive-tables", "interactive-warehouses"],
  concepts: ["streaming", "cdc", "snowpipe-streaming", "interactive-tables", "interactive-warehouses", "dedup"],
  summary:
    "How audit events can be streamed from Kafka into a CDC-enabled interactive table, deduplicated at query time, and made queryable within seconds of arrival.",
  level: "intermediate",
  minutes: 8,
  preview: ["Interactive streaming", "Interactive CDC"],
  grounded: [
    { title: "Interactive tables and warehouses", url: "https://docs.snowflake.com/en/user-guide/interactive", read: "2026-10-30" },
    { title: "CDC for interactive tables (preview)", url: "https://docs.snowflake.com/en/LIMITEDACCESS/interactive-cdc", read: "2026-10-30" },
    { title: "Streaming into interactive tables (preview)", url: "https://docs.snowflake.com/en/LIMITEDACCESS/interactive-streaming", read: "2026-10-30" },
    { title: "CREATE INTERACTIVE WAREHOUSE", url: "https://docs.snowflake.com/en/sql-reference/sql/create-interactive-warehouse", read: "2026-10-30" },
  ],
} satisfies Topic;
