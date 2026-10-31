import type { Topic } from "@/lib/content/schema";

export const meta = {
  slug: "clustering",
  title: "Clustering",
  category: "storage",
  order: 2,
  prereqs: ["micro-partitions-pruning"],
  concepts: ["clustering", "micro-partitions"],
  summary:
    "Overlap and clustering depth as measures of how well a table is clustered, how to choose a clustering key, Automatic Clustering as the serverless service that maintains it and consumes credits, and the system functions that report clustering information.",
  level: "intro",
  minutes: 7,
  preview: [],
  grounded: [
    { title: "Micro-partitions and data clustering", url: "https://docs.snowflake.com/en/user-guide/tables-clustering-micropartitions", read: "2026-10-31" },
    { title: "Clustering keys and clustered tables", url: "https://docs.snowflake.com/en/user-guide/tables-clustering-keys", read: "2026-10-31" },
    { title: "Automatic Clustering", url: "https://docs.snowflake.com/en/user-guide/tables-auto-reclustering", read: "2026-10-31" },
    { title: "SYSTEM$CLUSTERING_INFORMATION", url: "https://docs.snowflake.com/en/sql-reference/functions/system_clustering_information", read: "2026-10-31" },
    { title: "SYSTEM$CLUSTERING_DEPTH", url: "https://docs.snowflake.com/en/sql-reference/functions/system_clustering_depth", read: "2026-10-31" },
  ],
} satisfies Topic;
