import { User } from "lucide-react";
import { Callout, Checklist, Node, Partitions, type CellState, type ChecklistItem } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// The query is parsed and optimized, and the metadata kept for each
// micro-partition (the range of values in each column) lets micro-partitions
// that cannot match the filter be pruned. Months and counts are synthetic.

type S = Base & { parsed: boolean; optimized: boolean; ranges: boolean; pruned: boolean };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
const N = 18; // three micro-partitions per month, loaded in date order
const month = (i: number) => MONTHS[Math.floor(i / 3)];

const cells = (s: S) => Array.from({ length: N }, (_, i) => ({
  id: `c${i}`,
  label: s.ranges ? month(i) : undefined,
  state: (s.pruned ? (month(i) === "Mar" ? "match" : "pruned") : "idle") as CellState,
}));
const items = (s: S): ChecklistItem[] => [
  { id: "parse", label: "Parse the SQL", mark: s.parsed ? "✓" : "·", tone: s.parsed ? "green" : undefined, dim: !s.parsed },
  { id: "meta", label: "Look up micro-partition metadata", mark: s.ranges ? "✓" : "·", tone: s.ranges ? "green" : undefined, dim: !s.ranges },
  { id: "opt", label: "Optimize the plan", mark: s.optimized ? "✓" : "·", tone: s.optimized ? "green" : undefined, dim: !s.optimized },
];

export default defineScene<S>({
  id: "lq-plan",
  title: "Parsing, optimization and pruning",
  seed: 202,
  grid: { cols: 12, rows: 6.4 },
  init: () => ({ parsed: false, optimized: false, ranges: false, pruned: false }),
  actors: {
    table: {
      role: "source",
      at: [0, 0, 5.0, 4.0],
      view: (s) => (
        <Partitions title="ORDERS" sub={s.pruned ? "3 of 18 micro-partitions to scan" : "18 micro-partitions"} cols={6} cells={cells(s)}
                    legend={s.pruned ? ["match", "pruned"] : undefined} />
      ),
    },
    services: { role: "flow", at: [5.8, 0, 3.6, 4.0], view: (s) => <Checklist title="Cloud services" sub="query parsing and optimization" items={items(s)} t="sky" /> },
    user: { role: "consumer", at: [10.0, 0.8, 2.0, 2.4], view: () => <Node icon={User} title="Analyst" sub="submits a query" /> },
    sql: {
      role: "aside",
      at: [0, 4.6, 12, 1.6],
      view: () => <Callout title="The query" t="overlay"><code>SELECT SUM(amount) FROM orders WHERE order_month = 'Mar';</code></Callout>,
    },
  },
  beats: [
    {
      id: "parse",
      label: "Parse",
      caption: "Cloud services parse the submitted query.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["user", "services", "sql"]; });
        send("user", "services", "SELECT", { request: true, ms: 700, tone: "sky", arrive: (s) => { s.parsed = true; s.nods = ["services"]; } });
      },
    },
    {
      id: "metadata",
      label: "Metadata",
      caption: "The metadata for each micro-partition records the range of values it holds for every column, here order_month.",
      run: ({ step }) => {
        step(900, (s) => { s.ranges = true; s.focus = ["table", "services"]; s.nods = ["table"]; });
      },
    },
    {
      id: "prune",
      label: "Prune",
      caption: "Micro-partitions whose range excludes March are pruned, so only three of the eighteen need to be scanned.",
      run: ({ step }) => {
        step(1000, (s) => { s.pruned = true; s.focus = ["table"]; });
      },
    },
    {
      id: "plan",
      label: "Plan",
      caption: "The optimized plan, covering only the micro-partitions that can match, is ready to run on a warehouse.",
      run: ({ step }) => {
        step(900, (s) => { s.optimized = true; s.focus = []; s.nods = ["services"]; });
      },
    },
  ],
});
