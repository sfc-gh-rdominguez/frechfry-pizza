import { Zap } from "lucide-react";
import { Node, Query, Table, Timeline, type TableRow } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// Querying historical data with AT | BEFORE. An UPDATE changes a row; the
// version before the update is preserved for the retention period, so a query
// with AT(OFFSET => ...) can still read it. A point outside the retention
// period returns an error. Minutes and amounts are illustrative.

type Phase = "start" | "updated" | "past" | "outside";
type S = Base & { phase: Phase; count: number };

const rows = (s: S): TableRow[] => [
  { id: "o1", cells: ["1001", "40.00"] },
  ...(s.phase === "start"
    ? [{ id: "o2", cells: ["1002", "25.00"] }]
    : [
        { id: "o2", cells: ["1002", "27.50"], t: "peach" as const, note: "current" },
        { id: "o2-old", cells: ["1002", "25.00"], ghost: true, note: "old" },
      ]),
];

const sql = (s: S) =>
  s.phase === "past" ? "SELECT * FROM orders\n  AT(OFFSET => -60*5);"
  : s.phase === "outside" ? "SELECT * FROM orders\n  AT(OFFSET => -60*60*24*3);"
  : "SELECT * FROM orders;";

export default defineScene<S>({
  id: "tr-query",
  title: "Querying historical data",
  seed: 301,
  grid: { cols: 12, rows: 6.4 },
  init: () => ({ phase: "start", count: 0 }),
  actors: {
    table: {
      role: "source",
      at: [0, 0, 4.4, 3.8],
      view: (s) => <Table title="ORDERS" sub="retention 1 day" columns={["order_id", "amount"]} rows={rows(s)} t={s.phase === "updated" ? "peach" : undefined} />,
    },
    wh: { role: "flow", at: [5.0, 0.6, 2.4, 2.4], view: () => <Node icon={Zap} title="Warehouse" sub="runs the query" /> },
    query: {
      role: "consumer",
      at: [8.0, 0, 4.0, 3.8],
      view: (s) => (
        <Query title="Analyst" sql={sql(s)} count={s.count}
               note={s.phase === "outside" ? { label: "error: outside retention", tone: "red" } : s.phase === "past" ? { label: "version from 5 min ago", tone: "green" } : undefined} />
      ),
    },
    axis: {
      role: "aside",
      at: [0, 4.4, 12, 1.8],
      view: (s) => (
        <Timeline title="ORDERS over the last 3 days" span={72} unit="hours" cursor={72}
                  ticks={[
                    ...(s.phase === "start" ? [] : [{ at: 71.9, label: "UPDATE", tone: "peach" as const }]),
                    ...(s.phase === "outside" ? [{ at: 0, label: "AT −3 days", tone: "red" as const }] : []),
                  ]}
                  bands={[{ from: 48, to: 72, label: "retention period: 1 day", tone: "blue" }]} />
      ),
    },
  },
  wires: [
    { from: "table", to: "wh" },
    { from: "wh", to: "query" },
  ],
  beats: [
    {
      id: "update",
      label: "Update",
      caption: "After an UPDATE, the table shows the new amount, and the version from before the update is preserved.",
      run: ({ step }) => {
        step(300, (s) => { s.focus = ["table"]; });
        step(900, (s) => { s.phase = "updated"; s.nods = ["table"]; s.focus = ["table", "axis"]; });
      },
    },
    {
      id: "at",
      label: "AT an offset",
      caption: "A query with AT(OFFSET => -60*5) reads the table as it was five minutes ago, before the update.",
      run: ({ step, send }) => {
        step(300, (s) => { s.phase = "past"; s.focus = ["table", "wh", "query"]; });
        send("query", "wh", "AT(OFFSET)", { request: true, ms: 600 });
        send("table", "wh", "earlier version", { ms: 700 });
        send("wh", "query", "rows", { ms: 600, tone: "green", arrive: (s) => { s.count = 2; } });
      },
    },
    {
      id: "outside",
      label: "Outside retention",
      caption: "A point in time outside the table's retention period makes the query fail with an error.",
      run: ({ step, send }) => {
        step(300, (s) => { s.phase = "outside"; s.count = 0; s.focus = ["query", "wh", "axis"]; });
        send("query", "wh", "AT(OFFSET)", { request: true, ms: 600, tone: "red", arrive: (s) => { s.shakes = ["query"]; } });
        step(500, (s) => { s.focus = []; });
      },
    },
  ],
});
