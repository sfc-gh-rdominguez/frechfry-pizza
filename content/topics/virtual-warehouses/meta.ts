import type { Topic } from "@/lib/content/schema";

export const meta = {
  slug: "virtual-warehouses",
  title: "What a virtual warehouse is",
  category: "compute",
  order: 1,
  prereqs: ["three-layers"],
  concepts: ["virtual-warehouses"],
  summary:
    "A virtual warehouse is a cluster of compute resources that a session needs to run queries and DML. It has a size, from X-Small upward with credits per hour doubling at each step, and a type, standard or Snowpark-optimized, and it can be started, suspended and resized at any time.",
  level: "intro",
  minutes: 7,
  preview: [],
  grounded: [
    { title: "Overview of warehouses", url: "https://docs.snowflake.com/en/user-guide/warehouses-overview", read: "2026-10-31" },
    { title: "Working with warehouses", url: "https://docs.snowflake.com/en/user-guide/warehouses-tasks", read: "2026-10-31" },
    { title: "Snowpark-optimized warehouses", url: "https://docs.snowflake.com/en/user-guide/warehouses-snowpark-optimized", read: "2026-10-31" },
    { title: "CREATE WAREHOUSE", url: "https://docs.snowflake.com/en/sql-reference/sql/create-warehouse", read: "2026-10-31" },
    { title: "Warehouse considerations", url: "https://docs.snowflake.com/en/user-guide/warehouses-considerations", read: "2026-10-31" },
  ],
} satisfies Topic;
