import type { Topic } from "@/lib/content/schema";

export const meta = {
  slug: "time-travel-fail-safe",
  title: "Time Travel and Fail-safe",
  category: "storage",
  order: 3,
  prereqs: ["micro-partitions-pruning"],
  concepts: ["time-travel", "fail-safe"],
  summary:
    "How Time Travel lets you query, clone and restore data as it was within a retention period, how DATA_RETENTION_TIME_IN_DAYS sets that period by edition, and how Fail-safe follows it as a fixed 7-day period in which only Snowflake can recover data, with storage charged throughout.",
  level: "intro",
  minutes: 7,
  preview: [],
  grounded: [
    { title: "Understanding & using Time Travel", url: "https://docs.snowflake.com/en/user-guide/data-time-travel", read: "2026-10-31" },
    { title: "Understanding and viewing Fail-safe", url: "https://docs.snowflake.com/en/user-guide/data-failsafe", read: "2026-10-31" },
    { title: "Storage costs for Time Travel and Fail-safe", url: "https://docs.snowflake.com/en/user-guide/data-cdp-storage-costs", read: "2026-10-31" },
    { title: "Data storage considerations", url: "https://docs.snowflake.com/en/user-guide/tables-storage-considerations", read: "2026-10-31" },
  ],
} satisfies Topic;
