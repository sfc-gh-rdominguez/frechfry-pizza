import type { Topic } from "@/lib/content/schema";

export const meta = {
  slug: "schema-objects",
  title: "Tables, views and stages",
  category: "objects",
  order: 2,
  prereqs: ["account-database-schema"],
  concepts: ["object-hierarchy", "table-types"],
  summary:
    "The main objects inside a schema: tables that store rows, views that name a query (standard, secure and materialized), stages that hold or reference files for loading, and the file formats, sequences, streams and tasks that work alongside them.",
  level: "intro",
  minutes: 7,
  preview: [],
  grounded: [
    { title: "Overview of views", url: "https://docs.snowflake.com/en/user-guide/views-introduction", read: "2026-10-31" },
    { title: "Working with secure views", url: "https://docs.snowflake.com/en/user-guide/views-secure", read: "2026-10-31" },
    { title: "CREATE VIEW", url: "https://docs.snowflake.com/en/sql-reference/sql/create-view", read: "2026-10-31" },
    { title: "Choosing an internal stage for local files", url: "https://docs.snowflake.com/en/user-guide/data-load-local-file-system-create-stage", read: "2026-10-31" },
    { title: "Staging data", url: "https://docs.snowflake.com/en/user-guide/data-load-considerations-stage", read: "2026-10-31" },
    { title: "CREATE STAGE", url: "https://docs.snowflake.com/en/sql-reference/sql/create-stage", read: "2026-10-31" },
    { title: "CREATE FILE FORMAT", url: "https://docs.snowflake.com/en/sql-reference/sql/create-file-format", read: "2026-10-31" },
    { title: "CREATE SEQUENCE", url: "https://docs.snowflake.com/en/sql-reference/sql/create-sequence", read: "2026-10-31" },
    { title: "CREATE STREAM", url: "https://docs.snowflake.com/en/sql-reference/sql/create-stream", read: "2026-10-31" },
    { title: "CREATE TASK", url: "https://docs.snowflake.com/en/sql-reference/sql/create-task", read: "2026-10-31" },
    { title: "GRANT <privileges> … TO ROLE", url: "https://docs.snowflake.com/en/sql-reference/sql/grant-privilege", read: "2026-10-31" },
  ],
} satisfies Topic;
