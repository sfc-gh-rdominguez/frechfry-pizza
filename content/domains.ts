import type { Domain } from "@/lib/content/schema";

// The level above categories, in the order a reader would learn them: what
// Snowflake is made of, how data gets in, how it's reshaped, how it's served.
// Provisional: names and order should end up mirroring the documentation.
export const domains: Domain[] = [
  { slug: "fundamentals", title: "Fundamentals", blurb: "How Snowflake holds data and runs queries.", order: 1 },
  { slug: "ingestion", title: "Ingestion", blurb: "Getting data into Snowflake, in batches and as streams.", order: 2 },
  { slug: "transformation", title: "Transformation", blurb: "Deriving and refreshing tables from other tables.", order: 3 },
  { slug: "serving", title: "Serving", blurb: "Answering queries for applications, dashboards and APIs.", order: 4 },
];
