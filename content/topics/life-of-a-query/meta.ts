import type { Topic } from "@/lib/content/schema";

export const meta = {
  slug: "life-of-a-query",
  title: "The life of a query",
  category: "architecture",
  order: 2,
  prereqs: ["three-layers"],
  concepts: ["cloud-services", "micro-partitions", "persisted-results"],
  summary:
    "One query from sign-in to result: authentication and authorization against the active role, parsing and optimization with micro-partition pruning, execution on a warehouse and its cache, and the persisted result that an identical query can reuse.",
  level: "intro",
  minutes: 8,
  preview: [],
  grounded: [
    { title: "Snowflake key concepts and architecture", url: "https://docs.snowflake.com/en/user-guide/intro-key-concepts", read: "2026-10-31" },
    { title: "Overview of access control", url: "https://docs.snowflake.com/en/user-guide/security-access-control-overview", read: "2026-10-31" },
    { title: "Micro-partitions and data clustering", url: "https://docs.snowflake.com/en/user-guide/tables-clustering-micropartitions", read: "2026-10-31" },
    { title: "Overview of warehouses", url: "https://docs.snowflake.com/en/user-guide/warehouses-overview", read: "2026-10-31" },
    { title: "Warehouse considerations", url: "https://docs.snowflake.com/en/user-guide/warehouses-considerations", read: "2026-10-31" },
    { title: "Using persisted query results", url: "https://docs.snowflake.com/en/user-guide/querying-persisted-results", read: "2026-10-31" },
  ],
} satisfies Topic;
