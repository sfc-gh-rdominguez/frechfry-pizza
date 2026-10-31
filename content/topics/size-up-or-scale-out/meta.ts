import type { Topic } from "@/lib/content/schema";

export const meta = {
  slug: "size-up-or-scale-out",
  title: "Size up or scale out",
  category: "compute",
  order: 3,
  prereqs: ["warehouse-billing"],
  concepts: ["virtual-warehouses", "multi-cluster-scaling", "credits"],
  summary:
    "Resizing a warehouse (scaling up) helps larger, more complex queries; adding clusters to a multi-cluster warehouse (scaling out) handles many concurrent queries. MIN_CLUSTER_COUNT and MAX_CLUSTER_COUNT set Maximized or Auto-scale mode, and the Standard or Economy scaling policy trades queuing against credits.",
  level: "intro",
  minutes: 7,
  preview: [],
  grounded: [
    { title: "Multi-cluster warehouses", url: "https://docs.snowflake.com/en/user-guide/warehouses-multicluster", read: "2026-10-31" },
    { title: "Warehouse considerations", url: "https://docs.snowflake.com/en/user-guide/warehouses-considerations", read: "2026-10-31" },
    { title: "Increasing warehouse size", url: "https://docs.snowflake.com/en/user-guide/performance-query-warehouse-size", read: "2026-10-31" },
    { title: "Overview of warehouses", url: "https://docs.snowflake.com/en/user-guide/warehouses-overview", read: "2026-10-31" },
    { title: "CREATE WAREHOUSE", url: "https://docs.snowflake.com/en/sql-reference/sql/create-warehouse", read: "2026-10-31" },
  ],
} satisfies Topic;
