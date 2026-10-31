import type { Category } from "@/lib/content/schema";

export const categories: Category[] = [
  {
    slug: "interactive-analytics",
    domain: "serving",
    title: "Interactive Analytics",
    blurb: "Low-latency, high-concurrency queries with interactive tables and interactive warehouses, and the ingestion paths that keep them current.",
    icon: "Zap",
    order: 1,
    intro: [
      "Interactive analytics is Snowflake’s answer to queries that need to come back in well under a second while many people run them at once: the dashboards, embedded analytics and APIs that sit in front of an application rather than an analyst. Two objects work together to do it. An [[interactive-tables|interactive table]] stores data laid out by a required clustering key, and an [[interactive-warehouses|interactive warehouse]] serves queries against it from a warm local cache.",
      "The topics here follow that pairing through its life: creating the table and choosing its key, keeping it current with auto-refresh or streaming and [[cdc|change data capture]], shaping [[query-design|selective queries]] and [[cache-warming|warming the cache]], [[multi-cluster-scaling|scaling for concurrency]], and what it all costs under [[interactive-billing|interactive billing]].",
      "In the wider platform, interactive analytics is a serving layer. Data still arrives through Snowflake’s ingestion paths and is shaped by its transformation features; standard warehouses still do the loading, refreshing and heavy analytical work. Interactive tables and warehouses take the narrow, repetitive, latency-sensitive part of the workload off them.",
    ],
  },
  {
    slug: "ingestion",
    domain: "ingestion",
    title: "Ingestion",
    blurb: "Loading data into Snowflake in batches, as streams, and as change data capture.",
    icon: "ArrowDownToLine",
    order: 2,
    intro: [
      "Ingestion is how data gets into Snowflake in the first place. Data can be loaded in batches from files, or it can arrive continuously as [[streaming]] rows through [[snowpipe-streaming|Snowpipe Streaming]] channels, without being staged as files first. When the source is another system’s changes rather than new facts, [[cdc|change data capture]] records each insert or update as a new version of a row, so the current state can be read by key.",
      "Ingestion sits at the start of every pipeline. What lands here is what transformation features refresh from, what storage policies retain and replicate, and what interactive tables serve. The choice of path sets how fresh everything downstream can be.",
    ],
  },
  {
    slug: "transformation",
    domain: "transformation",
    title: "Transformation",
    blurb: "Deriving tables from other tables: dynamic tables, materialized views, and refresh schedules.",
    icon: "Workflow",
    order: 3,
    intro: [
      "Transformation covers tables that are derived from other tables and kept up to date by Snowflake rather than by a hand-written job. A [[dynamic-tables|dynamic table]] stores the result of a query and refreshes it to stay within a [[target-lag|target lag]]; a [[materialized-views|materialized view]] stores a precomputed result, typically an aggregation, so queries can read it instead of recomputing it.",
      "It sits between ingestion and serving. Raw data arrives through ingestion; transformation reshapes and pre-aggregates it; the results are queried directly or served through interactive tables, which can use the same target-lag refresh model.",
    ],
  },
  {
    slug: "storage",
    domain: "fundamentals",
    title: "Storage",
    blurb: "How table data is laid out, retained, and replicated.",
    icon: "HardDrive",
    order: 4,
    intro: [
      "Storage is about how table data is physically held. Snowflake divides every table into [[micro-partitions|micro-partitions]] and keeps metadata about the values in each, which is what lets a query skip, or prune, the ones it doesn’t need. Tables can also be held in open formats as [[iceberg-tables|Iceberg tables]], kept only as long as they are needed with [[storage-lifecycle-policies|storage lifecycle policies]], and copied to other regions or accounts through [[replication]].",
      "Storage underlies everything else on this site. How data is clustered decides how much a query has to read, retention decides what history is available, and replication decides what survives a regional outage.",
    ],
  },
];
