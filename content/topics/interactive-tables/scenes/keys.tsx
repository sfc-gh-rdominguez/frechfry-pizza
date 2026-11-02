import { Search } from "lucide-react";
import { Node, Partitions } from "@/components/actors";
import type { CellState } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// The same rows, clustered two ways. The query filters on tenant_id and a
// recent day. A key on the filtered column prunes; a key on another column
// leaves every micro-partition spanning many tenants.

type Key = "date" | "tenant" | "both";
type S = Base & { poor: CellState[]; good: CellState[]; key: Key; ran: { poor: boolean; good: boolean } };

const N = 24;
const idle = (): CellState[] => Array.from({ length: N }, () => "idle");
// Clustered by event_date: each partition is one day-slice but covers almost all tenants.
const POOR_HITS = [0, 1, 2, 4, 5, 6, 8, 9, 10, 12, 13, 14, 16, 17, 18, 20, 21, 22, 23];
// Clustered by tenant_id: tenant t4 sits in three adjacent partitions.
const GOOD_HITS = [8, 9, 10];
// Clustered by (tenant_id, event_date): within t4, only the latest day.
const BOTH_HITS = [10];

const POOR_LABELS = Array.from({ length: N }, (_, i) => `d${i + 1}`);
const GOOD_LABELS = Array.from({ length: N }, (_, i) => `t${Math.floor(i / (N / 9)) + 1}`);

export default defineScene<S>({
  id: "it-keys",
  title: "Choosing CLUSTER BY columns",
  seed: 22,
  grid: { cols: 12, rows: 7.5 },
  init: () => ({ poor: idle(), good: idle(), key: "tenant", ran: { poor: false, good: false } }),
  actors: {
    query: {
      role: "consumer",
      at: [8.4, 2.3, 3.6, 2.8],
      view: (s) => <Node icon={Search} title="Typical query" t="teal"
                         sub={s.key === "both" ? "WHERE tenant_id = 't4' AND event_date = today" : "WHERE tenant_id = 't4'"} />,
    },
    poor: {
      role: "source",
      at: [0, 0, 7.6, 3.4],
      view: (s) => {
        const read = s.poor.filter((c) => c === "match").length;
        return <Partitions title="CLUSTER BY (event_date)" sub="key does not match the filter" cols={8}
                           cells={s.poor.map((state, i) => ({ id: `p${i}`, state, label: POOR_LABELS[i] }))}
                           footer={s.ran.poor ? `${read} of ${N} read` : "not queried yet"} />;
      },
    },
    good: {
      role: "source",
      at: [0, 3.55, 7.6, 3.95],
      view: (s) => {
        const read = s.good.filter((c) => c === "match").length;
        return <Partitions title={s.key === "both" ? "CLUSTER BY (tenant_id, event_date)" : "CLUSTER BY (tenant_id)"} sub="key matches the filter" cols={8}
                           cells={s.good.map((state, i) => ({ id: `g${i}`, state, label: GOOD_LABELS[i] }))}
                           footer={s.ran.good ? `${read} of ${N} read` : "not queried yet"} legend={["match", "pruned"]} />;
      },
    },
  },
  wires: [
    { from: "poor", to: "query" },
    { from: "good", to: "query" },
  ],
  beats: [
    {
      id: "query",
      label: "The usual filter",
      caption: "Most queries filter on tenant_id; two copies of the table are clustered differently.",
      run: ({ step }) => {
        step(400, (s) => { s.focus = ["query"]; });
        step(800, (s) => { s.focus = ["query", "poor", "good"]; s.nods = ["query"]; });
      },
    },
    {
      id: "poor",
      label: "A poor key",
      caption: "Clustered by date, nearly every micro-partition spans tenant t4 and must be read.",
      run: ({ send, step }) => {
        step(300, (s) => { s.focus = ["query", "poor"]; });
        send("query", "poor", "t4", { ms: 700, tone: "peach", request: true });
        step(900, (s) => { s.poor = s.poor.map((_, i) => (POOR_HITS.includes(i) ? "match" : "pruned")); s.ran.poor = true; s.shakes = ["poor"]; });
      },
    },
    {
      id: "good",
      label: "A matching key",
      caption: "Clustered by tenant_id, only the three micro-partitions holding t4 are read.",
      run: ({ send, step }) => {
        step(300, (s) => { s.focus = ["query", "good"]; });
        send("query", "good", "t4", { ms: 700, tone: "teal", request: true });
        step(900, (s) => { s.good = s.good.map((_, i) => (GOOD_HITS.includes(i) ? "match" : "pruned")); s.ran.good = true; s.nods = ["good"]; });
      },
    },
    {
      id: "both",
      label: "Two columns",
      caption: "Adding the date as a second key column narrows a tenant-and-day query to a single micro-partition.",
      run: ({ send, step }) => {
        step(400, (s) => { s.key = "both"; s.good = idle(); s.ran.good = false; s.focus = ["query", "good"]; });
        send("query", "good", "t4, today", { ms: 700, tone: "teal", request: true });
        step(900, (s) => { s.good = s.good.map((_, i) => (BOTH_HITS.includes(i) ? "match" : "pruned")); s.ran.good = true; s.nods = ["good"]; });
      },
    },
  ],
});
