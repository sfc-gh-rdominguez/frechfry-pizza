import type { Topic } from "@/lib/content/schema";

export const meta = {
  slug: "three-layers",
  title: "Storage, compute and cloud services",
  category: "architecture",
  order: 1,
  prereqs: [],
  concepts: ["storage-compute-separation", "cloud-services", "micro-partitions"],
  summary:
    "The three layers of Snowflake's architecture: database storage, which holds tables as micro-partitions in cloud storage; compute, made of independent virtual warehouses; and the cloud services that coordinate a request from sign-in to dispatch.",
  level: "intro",
  minutes: 6,
  preview: [],
  grounded: [
    { title: "Snowflake key concepts and architecture", url: "https://docs.snowflake.com/en/user-guide/intro-key-concepts", read: "2026-10-31" },
    { title: "Micro-partitions and data clustering", url: "https://docs.snowflake.com/en/user-guide/tables-clustering-micropartitions", read: "2026-10-31" },
    { title: "Overview of warehouses", url: "https://docs.snowflake.com/en/user-guide/warehouses-overview", read: "2026-10-31" },
  ],
} satisfies Topic;
