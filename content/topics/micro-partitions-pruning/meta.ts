import type { Topic } from "@/lib/content/schema";

export const meta = {
  slug: "micro-partitions-pruning",
  title: "Micro-partitions and pruning",
  category: "storage",
  order: 1,
  prereqs: ["life-of-a-query"],
  concepts: ["micro-partitions"],
  summary:
    "How table data is stored in small columnar micro-partitions with metadata about each one, how that metadata lets queries prune first micro-partitions and then columns, which predicates can't prune, and how the order of loading gives a table its natural clustering.",
  level: "intro",
  minutes: 6,
  preview: [],
  grounded: [
    { title: "Micro-partitions and data clustering", url: "https://docs.snowflake.com/en/user-guide/tables-clustering-micropartitions", read: "2026-10-31" },
  ],
} satisfies Topic;
