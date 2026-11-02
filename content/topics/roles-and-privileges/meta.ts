import type { Topic } from "@/lib/content/schema";

export const meta = {
  slug: "roles-and-privileges",
  title: "Roles, privileges and securable objects",
  category: "access-control",
  order: 1,
  prereqs: ["account-database-schema", "life-of-a-query"],
  concepts: ["securable-objects", "privileges", "roles"],
  summary:
    "How Snowflake decides access: owners, roles and direct grants; securable objects in their containers; the privileges a query needs at every level; and GRANT and REVOKE.",
  level: "intro",
  minutes: 6,
  preview: [],
  grounded: [
    { title: "Overview of access control", url: "https://docs.snowflake.com/en/user-guide/security-access-control-overview", read: "2026-10-31" },
    { title: "Access control privileges", url: "https://docs.snowflake.com/en/user-guide/security-access-control-privileges", read: "2026-10-31" },
    { title: "Access control best practices", url: "https://docs.snowflake.com/en/user-guide/security-access-control-considerations", read: "2026-10-31" },
    { title: "Configuring access control", url: "https://docs.snowflake.com/en/user-guide/security-access-control-configure", read: "2026-10-31" },
    { title: "GRANT <privileges> … TO ROLE", url: "https://docs.snowflake.com/en/sql-reference/sql/grant-privilege", read: "2026-10-31" },
    { title: "REVOKE <privileges> … FROM ROLE", url: "https://docs.snowflake.com/en/sql-reference/sql/revoke-privilege", read: "2026-10-31" },
    { title: "GRANT ROLE", url: "https://docs.snowflake.com/en/sql-reference/sql/grant-role", read: "2026-10-31" },
    { title: "CREATE SCHEMA", url: "https://docs.snowflake.com/en/sql-reference/sql/create-schema", read: "2026-10-31" },
  ],
} satisfies Topic;
