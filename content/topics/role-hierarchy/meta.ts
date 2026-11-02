import type { Topic } from "@/lib/content/schema";

export const meta = {
  slug: "role-hierarchy",
  title: "The role hierarchy and system roles",
  category: "access-control",
  order: 2,
  prereqs: ["roles-and-privileges"],
  concepts: ["role-hierarchy", "roles"],
  summary:
    "Roles granted to roles and the privileges inherited upward; the system-defined roles and where custom roles belong; precautions for ACCOUNTADMIN; and database roles granted to account roles.",
  level: "intro",
  minutes: 6,
  preview: [],
  grounded: [{ title: "Overview of access control", url: "https://docs.snowflake.com/en/user-guide/security-access-control-overview", read: "2026-10-31" }],
} satisfies Topic;
