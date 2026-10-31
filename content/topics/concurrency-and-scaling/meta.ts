import type { Topic } from "@/lib/content/schema";

export const meta = {
  slug: "concurrency-and-scaling",
  title: "Concurrency and scaling",
  category: "interactive-analytics",
  order: 8,
  prereqs: ["interactive-warehouses", "size-up-or-scale-out"],
  concepts: ["multi-cluster-scaling", "interactive-warehouses"],
  summary:
    "How concurrent queries queue on a single cluster, how MIN_CLUSTER_COUNT and MAX_CLUSTER_COUNT let an interactive warehouse add clusters under load, how scheduled tasks prepare for daily peaks, and what each added cluster costs.",
  level: "intro",
  minutes: 6,
  preview: [],
  grounded: [
    { title: "Interactive tables and warehouses", url: "https://docs.snowflake.com/en/user-guide/interactive", read: "2026-10-30" },
    { title: "Performance for Snowflake interactive analytics", url: "https://docs.snowflake.com/en/user-guide/interactive-performance", read: "2026-10-30" },
    { title: "Multi-cluster warehouses", url: "https://docs.snowflake.com/en/user-guide/warehouses-multicluster", read: "2026-10-30" },
    { title: "CREATE INTERACTIVE WAREHOUSE", url: "https://docs.snowflake.com/en/sql-reference/sql/create-interactive-warehouse", read: "2026-10-30" },
    { title: "ALTER WAREHOUSE", url: "https://docs.snowflake.com/en/sql-reference/sql/alter-warehouse", read: "2026-10-30" },
  ],
} satisfies Topic;
