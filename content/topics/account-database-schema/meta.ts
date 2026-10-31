import type { Topic } from "@/lib/content/schema";

export const meta = {
  slug: "account-database-schema",
  title: "Accounts, databases and schemas",
  category: "objects",
  order: 1,
  prereqs: [],
  concepts: ["object-hierarchy"],
  summary:
    "How Snowflake organizes objects: an account contains databases, each database contains schemas (starting with PUBLIC and INFORMATION_SCHEMA), and each schema contains tables, views and other objects. Covers fully qualified names, how the session's current database, schema and search path resolve partial names, and which objects belong to the account itself.",
  level: "intro",
  minutes: 7,
  preview: [],
  grounded: [
    { title: "Database, schema, and share DDL", url: "https://docs.snowflake.com/en/sql-reference/ddl-database", read: "2026-10-31" },
    { title: "CREATE DATABASE", url: "https://docs.snowflake.com/en/sql-reference/sql/create-database", read: "2026-10-31" },
    { title: "CREATE SCHEMA", url: "https://docs.snowflake.com/en/sql-reference/sql/create-schema", read: "2026-10-31" },
    { title: "Object name resolution", url: "https://docs.snowflake.com/en/sql-reference/name-resolution", read: "2026-10-31" },
    { title: "Identifier requirements", url: "https://docs.snowflake.com/en/sql-reference/identifiers-syntax", read: "2026-10-31" },
    { title: "Overview of access control", url: "https://docs.snowflake.com/en/user-guide/security-access-control-overview", read: "2026-10-31" },
    { title: "GRANT <privileges> … TO ROLE", url: "https://docs.snowflake.com/en/sql-reference/sql/grant-privilege", read: "2026-10-31" },
    { title: "CREATE ROLE", url: "https://docs.snowflake.com/en/sql-reference/sql/create-role", read: "2026-10-31" },
  ],
} satisfies Topic;
