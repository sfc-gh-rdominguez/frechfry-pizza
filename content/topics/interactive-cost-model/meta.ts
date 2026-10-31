import type { Topic } from "@/lib/content/schema";

export const meta = {
  slug: "interactive-cost-model",
  title: "The cost model",
  category: "interactive-analytics",
  order: 10,
  prereqs: ["interactive-warehouses", "concurrency-and-scaling", "warehouse-billing"],
  concepts: ["interactive-billing", "multi-cluster-scaling"],
  summary:
    "How interactive warehouses are billed: a one-hour minimum per resume followed by per-second billing, why repeated resumes are billed twice and AUTO_SUSPEND is at least 24 hours, the one-hour minimum for each auto-scaled cluster, and storage and refresh costs.",
  level: "intro",
  minutes: 6,
  preview: [],
  grounded: [
    { title: "Interactive tables and warehouses", url: "https://docs.snowflake.com/en/user-guide/interactive", read: "2026-10-30" },
    { title: "CREATE INTERACTIVE WAREHOUSE", url: "https://docs.snowflake.com/en/sql-reference/sql/create-interactive-warehouse", read: "2026-10-30" },
    { title: "Multi-cluster warehouses", url: "https://docs.snowflake.com/en/user-guide/warehouses-multicluster", read: "2026-10-30" },
  ],
} satisfies Topic;
