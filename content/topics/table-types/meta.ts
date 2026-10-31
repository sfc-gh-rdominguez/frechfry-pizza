import type { Topic } from "@/lib/content/schema";

export const meta = {
  slug: "table-types",
  title: "Table types at a glance",
  category: "storage",
  order: 5,
  prereqs: ["time-travel-fail-safe"],
  concepts: ["table-types", "iceberg-tables", "time-travel", "fail-safe"],
  summary:
    "How permanent, transient and temporary tables differ in lifetime, visibility, Time Travel and Fail-safe, why the latter two keep storage costs down, and a short map of Iceberg, external, hybrid, interactive and dynamic tables.",
  level: "intro",
  minutes: 6,
  preview: [],
  grounded: [
    { title: "Working with temporary and transient tables", url: "https://docs.snowflake.com/en/user-guide/tables-temp-transient", read: "2026-10-31" },
    { title: "Storage costs for Time Travel and Fail-safe", url: "https://docs.snowflake.com/en/user-guide/data-cdp-storage-costs", read: "2026-10-31" },
    { title: "Data storage considerations", url: "https://docs.snowflake.com/en/user-guide/tables-storage-considerations", read: "2026-10-31" },
    { title: "Snowflake key concepts and architecture", url: "https://docs.snowflake.com/en/user-guide/intro-key-concepts", read: "2026-10-31" },
    { title: "Apache Iceberg tables", url: "https://docs.snowflake.com/en/user-guide/tables-iceberg", read: "2026-10-31" },
    { title: "Hybrid tables", url: "https://docs.snowflake.com/en/user-guide/tables-hybrid", read: "2026-10-31" },
    { title: "Dynamic tables", url: "https://docs.snowflake.com/en/user-guide/dynamic-tables/overview", read: "2026-10-31" },
    { title: "Introduction to external tables", url: "https://docs.snowflake.com/en/user-guide/tables-external-intro", read: "2026-10-31" },
    { title: "Snowflake interactive analytics", url: "https://docs.snowflake.com/en/user-guide/interactive", read: "2026-10-31" },
  ],
} satisfies Topic;
