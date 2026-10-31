import type { Topic } from "@/lib/content/schema";

export const meta = {
  slug: "result-and-warehouse-caches",
  title: "Persisted results and the warehouse cache",
  category: "caching",
  order: 1,
  prereqs: ["virtual-warehouses"],
  concepts: ["persisted-results", "warehouse-cache"],
  summary:
    "The two caches a query can benefit from: the warehouse cache of table data, which belongs to one running warehouse and grows with its size, and the persisted result, which can be returned without execution, post-processed with RESULT_SCAN, and complemented by operations that only touch micro-partition metadata.",
  level: "intro",
  minutes: 7,
  preview: [],
  grounded: [
    { title: "Using persisted query results", url: "https://docs.snowflake.com/en/user-guide/querying-persisted-results", read: "2026-10-31" },
    { title: "Optimizing the warehouse cache", url: "https://docs.snowflake.com/en/user-guide/performance-query-warehouse-cache", read: "2026-10-31" },
    { title: "Warehouse considerations", url: "https://docs.snowflake.com/en/user-guide/warehouses-considerations", read: "2026-10-31" },
    { title: "Micro-partitions and data clustering", url: "https://docs.snowflake.com/en/user-guide/tables-clustering-micropartitions", read: "2026-10-31" },
    { title: "RESULT_SCAN", url: "https://docs.snowflake.com/en/sql-reference/functions/result_scan", read: "2026-10-31" },
  ],
} satisfies Topic;
