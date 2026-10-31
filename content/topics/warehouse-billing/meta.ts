import type { Topic } from "@/lib/content/schema";

export const meta = {
  slug: "warehouse-billing",
  title: "Suspend, resume and billing",
  category: "compute",
  order: 2,
  prereqs: ["virtual-warehouses"],
  concepts: ["credits", "virtual-warehouses"],
  summary:
    "Warehouses are billed per second while running, with a 60-second minimum each time they start or resume. AUTO_SUSPEND and AUTO_RESUME automate stopping and starting; setting them against the gaps in a workload weighs repeated minimums and a dropped warehouse cache against paying for idle time.",
  level: "intro",
  minutes: 7,
  preview: [],
  grounded: [
    { title: "Overview of warehouses", url: "https://docs.snowflake.com/en/user-guide/warehouses-overview", read: "2026-10-31" },
    { title: "Warehouse considerations", url: "https://docs.snowflake.com/en/user-guide/warehouses-considerations", read: "2026-10-31" },
    { title: "Understanding compute cost", url: "https://docs.snowflake.com/en/user-guide/cost-understanding-compute", read: "2026-10-31" },
    { title: "CREATE WAREHOUSE", url: "https://docs.snowflake.com/en/sql-reference/sql/create-warehouse", read: "2026-10-31" },
    { title: "Working with warehouses", url: "https://docs.snowflake.com/en/user-guide/warehouses-tasks", read: "2026-10-31" },
  ],
} satisfies Topic;
