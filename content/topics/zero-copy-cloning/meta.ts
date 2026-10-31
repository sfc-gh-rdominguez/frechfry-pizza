import type { Topic } from "@/lib/content/schema";

export const meta = {
  slug: "zero-copy-cloning",
  title: "Zero-copy cloning",
  category: "storage",
  order: 4,
  prereqs: ["time-travel-fail-safe"],
  concepts: ["cloning", "micro-partitions"],
  summary:
    "How CREATE … CLONE copies a table, schema or database by sharing its micro-partitions until either side changes, how AT | BEFORE clones an earlier state, and what a database clone does and doesn't bring with it, from external tables and stages to grants.",
  level: "intro",
  minutes: 6,
  preview: [],
  grounded: [
    { title: "Cloning considerations", url: "https://docs.snowflake.com/en/user-guide/object-clone", read: "2026-10-31" },
    { title: "CREATE <object> … CLONE", url: "https://docs.snowflake.com/en/sql-reference/sql/create-clone", read: "2026-10-31" },
    { title: "Data storage considerations", url: "https://docs.snowflake.com/en/user-guide/tables-storage-considerations", read: "2026-10-31" },
    { title: "Understanding & using Time Travel", url: "https://docs.snowflake.com/en/user-guide/data-time-travel", read: "2026-10-31" },
  ],
} satisfies Topic;
