import type { Category } from "@/lib/content/schema";

export const categories: Category[] = [
  {
    slug: "architecture",
    domain: "fundamentals",
    title: "Architecture",
    blurb: "The three layers Snowflake is built from, and what each one does when a query runs.",
    icon: "Boxes",
    order: 1,
    intro: [
      "Snowflake is built from three layers. Database storage holds every table once, in cloud storage, as compressed columnar [[micro-partitions|micro-partitions]]. Compute is made of virtual warehouses: independent clusters that run queries and do not share resources with one another. [[cloud-services|Cloud services]] coordinate the rest, from signing a user in to parsing a query and dispatching it to a warehouse.",
      "Because storage and compute are separate, any number of warehouses can read the same data without copying it or slowing each other down. That [[storage-compute-separation|separation of storage and compute]] is the idea most of Snowflake rests on, and the topics here follow it through a single query, from sign-in to a [[persisted-results|persisted result]].",
      "This is the first category on the path. Everything after it, from loading data to serving it to applications, assumes these three layers and refers back to them.",
    ],
  },
  {
    slug: "interactive-analytics",
    domain: "serving",
    title: "Interactive Analytics",
    blurb: "Low-latency, high-concurrency queries with interactive tables and interactive warehouses, and the ingestion paths that keep them current.",
    icon: "Zap",
    order: 8,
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
    order: 6,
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
    order: 7,
    intro: [
      "Transformation covers tables that are derived from other tables and kept up to date by Snowflake rather than by a hand-written job. A [[dynamic-tables|dynamic table]] stores the result of a query and refreshes it to stay within a [[target-lag|target lag]]; a [[materialized-views|materialized view]] stores a precomputed result, typically an aggregation, so queries can read it instead of recomputing it.",
      "It sits between ingestion and serving. Raw data arrives through ingestion; transformation reshapes and pre-aggregates it; the results are queried directly or served through interactive tables, which can use the same target-lag refresh model.",
    ],
  },
  {
    slug: "objects",
    domain: "fundamentals",
    title: "Objects and namespaces",
    blurb: "Where things live in Snowflake: accounts, databases, schemas, and the objects inside them.",
    icon: "FolderTree",
    order: 2,
    intro: [
      "Everything in Snowflake is an object, and every object has a place. An account holds databases; each database holds schemas; each schema holds the objects that contain or describe data, such as tables, views and stages. Some objects, such as warehouses, users and roles, belong to the account itself rather than to a schema. That [[object-hierarchy|object hierarchy]] is also a namespace: a table is named by the database and schema it sits in.",
      "This category comes between architecture and everything that uses it. Storage describes how a table's data is held; this describes where the table itself is. Governance, next on the path, grants privileges on exactly these objects, so the hierarchy here is the map those grants are drawn on.",
    ],
  },
  {
    slug: "compute",
    domain: "fundamentals",
    title: "Compute",
    blurb: "Virtual warehouses: what they are, how they're billed, and how they grow for bigger queries or more of them.",
    icon: "Cpu",
    order: 4,
    intro: [
      "Compute in Snowflake is the [[virtual-warehouses|virtual warehouse]]: a cluster of compute resources that runs queries and other statements. A warehouse has a size, can be started, suspended and resized at any time, and consumes credits only while it runs.",
      "The topics here go from what a warehouse is, to how its running time turns into credits, to the two ways it can grow: resizing it for larger queries, or [[multi-cluster-scaling|adding clusters]] for more concurrent ones. Interactive warehouses, in Serving, are a specialized kind of warehouse and build on all three.",
    ],
  },
  {
    slug: "caching",
    domain: "fundamentals",
    title: "Caching",
    blurb: "Why a repeated query can be faster: persisted results and the warehouse cache, and what clears them.",
    icon: "Layers",
    order: 5,
    intro: [
      "Snowflake avoids repeating work in more than one place. A query's [[persisted-results|persisted result]] can be returned again without running the query, and a running warehouse keeps a [[warehouse-cache|cache of the table data]] it has read so later queries can skip storage.",
      "Each of these lives at a different layer of the architecture and is cleared by different things: changed data, a different query, a suspended warehouse. This category closes Fundamentals by tying storage and compute together, and it underpins the cache warming that interactive warehouses depend on.",
    ],
  },
  {
    slug: "storage",
    domain: "fundamentals",
    title: "Storage",
    blurb: "How table data is laid out, retained, and replicated.",
    icon: "HardDrive",
    order: 3,
    intro: [
      "Storage is about how table data is physically held. Snowflake divides every table into [[micro-partitions|micro-partitions]] and keeps metadata about the values in each, which is what lets a query skip, or prune, the ones it doesn't need. How well a table's rows are grouped by the columns queries filter on, its [[clustering]], decides how much pruning is possible.",
      "Storage also keeps history. [[time-travel|Time Travel]] lets data be queried and restored as it was earlier, [[fail-safe|Fail-safe]] follows it as a last resort, and [[cloning|zero-copy cloning]] makes a copy that shares storage with the original. Which of these a table gets depends on its [[table-types|table type]]. Tables can also be held in open formats as [[iceberg-tables|Iceberg tables]], expired with [[storage-lifecycle-policies|storage lifecycle policies]], and copied to other accounts through [[replication]].",
      "Storage underlies everything else on this site. How data is clustered decides how much a query has to read, retention decides what history is available, and the table type decides what that history costs.",
    ],
  },
];
