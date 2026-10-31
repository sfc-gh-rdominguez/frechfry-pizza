import { Row } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// A map of the other kinds of table, stacked as alternatives in one column,
// grouped across three beats: where the data lives, which workloads they
// serve, and tables defined by a query.

type Group = "none" | "storage" | "serving" | "derived";
type S = Base & { group: Group };
const order: Group[] = ["none", "storage", "serving", "derived"];
const seen = (s: S, g: Group) => order.indexOf(s.group) >= order.indexOf(g);

const KINDS: { id: string; g: Group; title: string; sub: string; where: string }[] = [
  { id: "iceberg", g: "storage", title: "Iceberg tables", sub: "Apache Iceberg format, in external cloud storage or Snowflake storage", where: "Interactive analytics" },
  { id: "external", g: "storage", title: "External tables", sub: "read-only, over files in an external stage", where: "later on the path" },
  { id: "hybrid", g: "serving", title: "Hybrid tables", sub: "row-based, index lookups, row locking, enforced constraints", where: "later on the path" },
  { id: "interactive", g: "serving", title: "Interactive tables", sub: "for interactive warehouses, require CLUSTER BY", where: "Interactive analytics" },
  { id: "dynamic", g: "derived", title: "Dynamic tables", sub: "results of a SELECT, refreshed to a target lag", where: "Kafka streaming for CDC" },
];

export default defineScene<S>({
  id: "ty-others",
  title: "Other kinds of table",
  seed: 503,
  layout: "aside-only",
  grid: { cols: 12, rows: 6.4 },
  init: () => ({ group: "none" }),
  actors: Object.fromEntries(KINDS.map((k, i) => [k.id, {
    role: "aside" as const,
    at: [0, i * 1.28, 12, 1.12] as [number, number, number, number],
    view: (s: S) => <Row title={k.title} sub={k.sub} t={s.group === k.g ? "blue" : undefined} verdict={seen(s, k.g) ? { label: k.where, tone: k.where.startsWith("later") ? "overlay" : "green" } : undefined} />,
  }])),
  beats: [
    { id: "storage", label: "Where data lives", caption: "Iceberg tables store data in the open Apache Iceberg format, and external tables query files in an external stage.", run: ({ step }) => { step(900, (s) => { s.group = "storage"; s.focus = ["iceberg", "external"]; }); } },
    { id: "serving", label: "Workloads", caption: "Hybrid tables serve transactional lookups and writes, and interactive tables serve interactive warehouses.", run: ({ step }) => { step(900, (s) => { s.group = "serving"; s.focus = ["hybrid", "interactive"]; }); } },
    { id: "derived", label: "Defined by a query", caption: "A dynamic table holds the results of a query and is refreshed to meet a target lag.", run: ({ step }) => { step(900, (s) => { s.group = "derived"; s.focus = ["dynamic"]; }); step(500, (s) => { s.focus = []; }); } },
  ],
});
