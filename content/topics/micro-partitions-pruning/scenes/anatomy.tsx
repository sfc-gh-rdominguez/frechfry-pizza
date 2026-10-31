import { Search } from "lucide-react";
import { Callout, Checklist, Node, Partitions, type CellState, type ChecklistItem } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// Rows are divided into micro-partitions in the order they are loaded; each
// micro-partition stores its columns separately, and Snowflake keeps metadata
// about the rows in it. Months, columns and counts are synthetic.

type S = Base & { loaded: number; columnar: boolean; meta: number; shared: boolean };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
const N = 18;
const month = (i: number) => MONTHS[Math.floor(i / 3)];

const cells = (s: S) => Array.from({ length: N }, (_, i) => ({
  id: `c${i}`,
  label: i < s.loaded ? month(i) : undefined,
  state: (i < s.loaded ? (s.columnar && i === 7 ? "match" : "new") : "idle") as CellState,
}));
const items = (s: S): ChecklistItem[] => [
  "Range of values per column",
  "Number of distinct values",
  "Other properties for optimization",
].map((label, i) => ({ id: `m${i}`, label, mark: i < s.meta ? "✓" : "·", tone: i < s.meta ? "green" : undefined, dim: i >= s.meta }));

const COLUMNS = [["order_id", "10201–10388"], ["order_month", "Mar–Mar"], ["region", "EU–US"], ["amount", "4–910"]];

export default defineScene<S>({
  id: "mp-anatomy",
  title: "What a micro-partition is",
  seed: 301,
  grid: { cols: 12, rows: 6.6 },
  init: () => ({ loaded: 0, columnar: false, meta: 0, shared: false }),
  actors: {
    table: {
      role: "source",
      at: [0, 0, 4.8, 4.0],
      view: (s) => <Partitions title="ORDERS" sub={s.loaded ? `${s.loaded} micro-partitions` : "empty"} cols={6} cells={cells(s)} />,
    },
    meta: { role: "flow", at: [5.4, 0, 3.8, 4.0], view: (s) => <Checklist title="Metadata" sub="kept for every micro-partition" items={items(s)} t="sky" /> },
    queries: {
      role: "consumer",
      at: [9.8, 0.7, 2.2, 2.6],
      view: (s) => <Node icon={Search} title="Queries" sub="optimized with it" t={s.shared ? "blue" : undefined} />,
    },
    detail: {
      role: "aside",
      at: [0, 4.6, 12, 1.8],
      when: (s) => s.columnar,
      view: () => (
        <Callout title="One micro-partition, stored by column" t="overlay">
          {COLUMNS.map(([c, r]) => <span key={c} className="state tone-teal" style={{ marginRight: 8 }}><code>{c}</code> {r}</span>)}
        </Callout>
      ),
    },
  },
  wires: [{ from: "table", to: "meta" }, { from: "meta", to: "queries", when: (s) => s.shared }],
  beats: [
    {
      id: "load",
      label: "Load",
      caption: "Loaded rows are divided into micro-partitions in the order they arrive, so each holds rows from a single month.",
      run: ({ step }) => {
        step(300, (s) => { s.focus = ["table"]; });
        for (const n of [6, 12, 18]) step(450, (s) => { s.loaded = n; s.nods = ["table"]; });
      },
    },
    {
      id: "columnar",
      label: "Columnar",
      caption: "Inside each micro-partition the columns are stored, and compressed, independently of each other.",
      run: ({ step }) => {
        step(900, (s) => { s.columnar = true; s.focus = ["table", "detail"]; });
      },
    },
    {
      id: "metadata",
      label: "Metadata",
      caption: "For every micro-partition Snowflake records the range of values in each column, the number of distinct values and other properties.",
      run: ({ step }) => {
        step(300, (s) => { s.focus = ["table", "meta"]; });
        for (const n of [1, 2, 3]) step(400, (s) => { s.meta = n; s.nods = ["meta"]; });
      },
    },
    {
      id: "use",
      label: "Used by queries",
      caption: "The optimizer reads this metadata, not the data, to decide which micro-partitions a query needs.",
      run: ({ step, send }) => {
        step(200, (s) => { s.shared = true; s.focus = ["meta", "queries"]; });
        send("meta", "queries", "ranges", { ms: 700, tone: "sky", arrive: (s) => { s.nods = ["queries"]; } });
        step(400, (s) => { s.focus = []; });
      },
    },
  ],
});
