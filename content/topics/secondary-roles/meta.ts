import type { Topic } from "@/lib/content/schema";

export const meta = {
  slug: "secondary-roles",
  title: "Primary and secondary roles",
  category: "access-control",
  order: 4,
  prereqs: ["ownership-and-grants"],
  concepts: ["secondary-roles", "roles"],
  summary:
    "A session has one primary role, changed with USE ROLE, and any number of secondary roles set with USE SECONDARY ROLES. Statements use the combined privileges of both, except CREATE, which only the primary role authorizes and which makes the primary role the owner.",
  level: "intro",
  minutes: 6,
  preview: [],
  grounded: [
    { title: "Overview of access control", url: "https://docs.snowflake.com/en/user-guide/security-access-control-overview", read: "2026-10-31" },
    { title: "Access control considerations", url: "https://docs.snowflake.com/en/user-guide/security-access-control-considerations", read: "2026-10-31" },
    { title: "USE ROLE", url: "https://docs.snowflake.com/en/sql-reference/sql/use-role", read: "2026-10-31" },
    { title: "USE SECONDARY ROLES", url: "https://docs.snowflake.com/en/sql-reference/sql/use-secondary-roles", read: "2026-10-31" },
    { title: "GRANT <privileges> … TO ROLE", url: "https://docs.snowflake.com/en/sql-reference/sql/grant-privilege", read: "2026-10-31" },
  ],
} satisfies Topic;
