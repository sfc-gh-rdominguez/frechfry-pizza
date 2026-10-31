import type { Topic } from "@/lib/content/schema";

export const meta = {
  slug: "zero-copy-standard-iceberg",
  title: "Querying standard and Iceberg tables",
  category: "interactive-analytics",
  order: 6,
  prereqs: ["interactive-warehouses"],
  concepts: ["zero-copy", "iceberg-tables", "interactive-warehouses"],
  summary:
    "How an interactive warehouse queries standard, dynamic and Iceberg tables in place, how attached tables are warmed, and how the documentation compares the table types it can serve.",
  level: "intro",
  minutes: 6,
  preview: [],
  grounded: [
    { title: "Interactive tables and warehouses", url: "https://docs.snowflake.com/en/user-guide/interactive", read: "2026-10-30" },
    { title: "Performance for Snowflake interactive analytics", url: "https://docs.snowflake.com/en/user-guide/interactive-performance", read: "2026-10-30" },
    { title: "CREATE INTERACTIVE WAREHOUSE", url: "https://docs.snowflake.com/en/sql-reference/sql/create-interactive-warehouse", read: "2026-10-30" },
    { title: "ALTER WAREHOUSE", url: "https://docs.snowflake.com/en/sql-reference/sql/alter-warehouse", read: "2026-10-30" },
    { title: "Apache Iceberg tables", url: "https://docs.snowflake.com/en/user-guide/tables-iceberg", read: "2026-10-30" },
  ],
} satisfies Topic;
