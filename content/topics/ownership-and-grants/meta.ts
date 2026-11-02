import type { Topic } from "@/lib/content/schema";

export const meta = {
  slug: "ownership-and-grants",
  title: "Ownership and grants",
  category: "access-control",
  order: 3,
  prereqs: ["role-hierarchy"],
  concepts: ["ownership", "privileges", "securable-objects"],
  summary:
    "The role that creates an object owns it and decides who else gets access. Transferring ownership with COPY or REVOKE CURRENT GRANTS, future grants and their schema-over-database precedence, and managed access schemas that move grant decisions to the schema owner.",
  level: "intro",
  minutes: 7,
  preview: [],
  grounded: [
    { title: "Overview of access control", url: "https://docs.snowflake.com/en/user-guide/security-access-control-overview", read: "2026-10-31" },
    { title: "Access control considerations", url: "https://docs.snowflake.com/en/user-guide/security-access-control-considerations", read: "2026-10-31" },
    { title: "Configuring access control", url: "https://docs.snowflake.com/en/user-guide/security-access-control-configure", read: "2026-10-31" },
    { title: "GRANT <privileges> … TO ROLE", url: "https://docs.snowflake.com/en/sql-reference/sql/grant-privilege", read: "2026-10-31" },
    { title: "REVOKE <privileges> … FROM ROLE", url: "https://docs.snowflake.com/en/sql-reference/sql/revoke-privilege", read: "2026-10-31" },
    { title: "GRANT OWNERSHIP", url: "https://docs.snowflake.com/en/sql-reference/sql/grant-ownership", read: "2026-10-31" },
    { title: "CREATE SCHEMA", url: "https://docs.snowflake.com/en/sql-reference/sql/create-schema", read: "2026-10-31" },
  ],
} satisfies Topic;
