import type { Topic } from "@/lib/content/schema";

export const meta = {
  slug: "what-clears-a-cache",
  title: "What clears a cache",
  category: "caching",
  order: 2,
  prereqs: ["result-and-warehouse-caches"],
  concepts: ["persisted-results", "warehouse-cache", "credits"],
  summary:
    "What ends each cache: the 24-hour and 31-day limits on persisted results and the conditions that prevent reuse, the suspension or downsizing that drops a warehouse cache, and how to set AUTO_SUSPEND as a trade-off between credits and a warm cache.",
  level: "intro",
  minutes: 6,
  preview: [],
  grounded: [
    { title: "Using persisted query results", url: "https://docs.snowflake.com/en/user-guide/querying-persisted-results", read: "2026-10-31" },
    { title: "Optimizing the warehouse cache", url: "https://docs.snowflake.com/en/user-guide/performance-query-warehouse-cache", read: "2026-10-31" },
    { title: "Warehouse considerations", url: "https://docs.snowflake.com/en/user-guide/warehouses-considerations", read: "2026-10-31" },
  ],
} satisfies Topic;
