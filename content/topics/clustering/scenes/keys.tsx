import { Database, UserCog } from "lucide-react";
import { Callout, Checklist, Node, type ChecklistItem } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// An engineer defines a clustering key on a large table with ALTER TABLE.
// The checklist walks through the documented recommendations for choosing
// the key. Table size and column names are synthetic.

type S = Base & { sent: boolean; keyed: boolean; checks: number; sql: number };

const CHECKS = [
  "Very large table, many micro-partitions",
  "Columns used in selective filters, then joins",
  "Cardinality: not too low, not too high",
  "At most 3–4 columns or expressions",
  "Lowest cardinality column first",
];
const items = (s: S): ChecklistItem[] => CHECKS.map((label, i) => ({ id: `k${i}`, label, mark: i < s.checks ? "✓" : "·", tone: i < s.checks ? "green" : undefined, dim: i >= s.checks }));
const SQL = [
  "ALTER TABLE events CLUSTER BY (event_date);",
  "ALTER TABLE events CLUSTER BY (TO_DATE(event_ts), event_type);",
];

export default defineScene<S>({
  id: "cl-keys",
  title: "Choosing a clustering key",
  seed: 402,
  grid: { cols: 12, rows: 7.5 },
  init: () => ({ sent: false, keyed: false, checks: 0, sql: 0 }),
  actors: {
    table: {
      role: "source",
      at: [0, 0.4, 3.4, 3.0],
      view: (s) => (
        <Node icon={Database} title="EVENTS" sub="multi-TB table" t={s.keyed ? "green" : undefined}
              badges={[{ label: s.keyed ? "clustered" : "no clustering key", tone: s.keyed ? "green" : "overlay" }]} />
      ),
    },
    checks: { role: "flow", at: [3.9, 0, 5.1, 5.1], view: (s) => <Checklist title="Choosing the key" sub="documented recommendations" items={items(s)} t="sky" /> },
    eng: { role: "consumer", at: [9.5, 0.4, 2.5, 3.0], view: () => <Node icon={UserCog} title="Engineer" sub="defines the key" /> },
    sql: {
      role: "aside",
      at: [0, 5.6, 12, 1.7],
      view: (s) => <Callout title={s.sql ? "Key on an expression" : "Key on a column"} t="overlay"><code>{SQL[s.sql]}</code></Callout>,
    },
  },
  wires: [{ from: "table", to: "checks" }, { from: "checks", to: "eng" }],
  beats: [
    {
      id: "candidate",
      label: "Candidate table",
      caption: "Clustering keys suit very large tables that are queried often, selectively, and on the same few columns.",
      run: ({ step }) => {
        step(900, (s) => { s.checks = 1; s.focus = ["table", "checks"]; });
      },
    },
    {
      id: "columns",
      label: "Which columns",
      caption: "The first candidates are columns used in selective filters, such as a date, then columns used in joins.",
      run: ({ step }) => {
        step(900, (s) => { s.checks = 2; s.focus = ["checks", "sql"]; });
      },
    },
    {
      id: "cardinality",
      label: "Cardinality",
      caption: "A high-cardinality timestamp is clustered through an expression such as TO_DATE, which keeps its order but has far fewer values.",
      run: ({ step }) => {
        step(900, (s) => { s.checks = 3; s.sql = 1; s.focus = ["checks", "sql"]; });
      },
    },
    {
      id: "define",
      label: "Define",
      caption: "A key of two expressions, lowest cardinality first, is defined with ALTER TABLE … CLUSTER BY.",
      run: ({ step, send }) => {
        step(300, (s) => { s.checks = 5; s.focus = ["eng", "checks", "table"]; });
        send("eng", "checks", "CLUSTER BY", { request: true, ms: 550 });
        send("checks", "table", "CLUSTER BY", { request: true, ms: 550, arrive: (s) => { s.keyed = true; s.nods = ["table"]; } });
        step(400, (s) => { s.focus = []; });
      },
    },
  ],
});
