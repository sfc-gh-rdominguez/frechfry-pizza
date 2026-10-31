import type { Topic } from "@/lib/content/schema";

export const meta = {
  slug: "interactive-replication",
  title: "Replication and failover",
  category: "interactive-analytics",
  order: 11,
  prereqs: ["interactive-warehouses"],
  concepts: ["replication", "cache-warming"],
  summary:
    "How interactive tables and warehouses are replicated to another account, why the target region must support interactive warehouses, and why a replica warehouse should be kept running for consistent performance after failover.",
  level: "intermediate",
  minutes: 6,
  preview: [],
  grounded: [
    { title: "Interactive tables and warehouses", url: "https://docs.snowflake.com/en/user-guide/interactive", read: "2026-10-30" },
    { title: "Introduction to replication and failover across multiple accounts", url: "https://docs.snowflake.com/en/user-guide/account-replication-intro", read: "2026-10-30" },
    { title: "Cloud availability for Snowflake interactive analytics", url: "https://docs.snowflake.com/en/user-guide/interactive-cloud-availability", read: "2026-10-30" },
  ],
} satisfies Topic;
