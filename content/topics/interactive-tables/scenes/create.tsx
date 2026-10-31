import { Database, Search, Warehouse } from "lucide-react";
import { Node, Partitions, Query } from "@/components/actors";
import type { CellState } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// CREATE INTERACTIVE TABLE ... CLUSTER BY (tenant_id) AS SELECT ...
// A standard warehouse runs the CTAS. Rows land grouped by tenant, so each
// micro-partition covers a narrow range of tenants and a filter on tenant_id
// can prune the rest.

type Cell = { id: string; state: CellState; label?: string };
type S = Base & { src: Cell[]; dst: Cell[]; built: boolean; ran: boolean; result: boolean };

const N = 24;
// Unclustered source: each micro-partition's tenant range is wide.
const RANGES: [number, number][] = [[1, 8], [2, 9], [1, 6], [3, 9], [1, 9], [2, 7], [4, 9], [1, 5], [2, 8], [5, 9], [1, 7], [3, 8],
  [2, 9], [1, 4], [3, 7], [1, 9], [6, 9], [2, 6], [1, 8], [4, 8], [1, 3], [2, 9], [3, 9], [7, 9]];
const SRC_LABELS = RANGES.map(([lo, hi]) => `t${lo}–${hi}`);
const hasT4 = (label: string) => { const [lo, hi] = label.slice(1).split("–").map(Number); return lo <= 4 && 4 <= hi; };
// Clustered target: sorted by tenant, roughly 2–3 micro-partitions per tenant.
const DST_LABELS = Array.from({ length: N }, (_, i) => `t${Math.floor(i / (N / 9)) + 1}`);

export default defineScene<S>({
  id: "it-create",
  title: "Creating an interactive table with CLUSTER BY",
  seed: 21,
  grid: { cols: 12, rows: 6.4 },
  init: () => ({
    src: SRC_LABELS.map((label, i) => ({ id: `s${i}`, state: "idle", label })),
    dst: [], built: false, ran: false, result: false,
  }),
  actors: {
    src: { role: "source", at: [0, 0, 3.2, 3.6], view: (s) => <Partitions title="ORDERS_RAW" sub="standard table, unclustered" cols={6} cells={s.src} /> },
    wh: {
      role: "flow",
      at: [3.8, 0.65, 2.2, 2.3],
      view: (s) => <Node icon={Warehouse} title="Standard warehouse" sub="runs CREATE INTERACTIVE TABLE" t={s.built ? undefined : "blue"}
                         status={s.built ? { label: "done", tone: "green" } : s.dst.length ? { label: "writing", tone: "yellow" } : { label: "idle", tone: "overlay" }} />,
    },
    dst: {
      role: "flow",
      at: [6.6, 0, 2.8, 3.6],
      when: (s) => s.dst.length > 0,
      view: (s) => <Partitions title="ORDERS" sub="CLUSTER BY (tenant_id)" cols={6} cells={s.dst} badges={[{ label: "Interactive" }]}
                               legend={s.ran ? ["match", "pruned"] : undefined} />,
    },
    ddl: {
      role: "aside",
      at: [0, 4.1, 9.4, 2.2],
      view: (s) => <Query title="CTAS" sql={"CREATE INTERACTIVE TABLE orders\n  CLUSTER BY (tenant_id)\nAS SELECT * FROM orders_raw;"} count={s.dst.length} unit="partitions"
                          note={s.built ? { label: "static table", tone: "green" } : undefined} />,
    },
    query: {
      role: "consumer",
      at: [10.0, 0, 2.0, 2.3],
      when: (s) => s.ran,
      view: () => <Node icon={Search} title="Query" sub="tenant_id = 't4'" t="teal" />,
    },
    result: {
      role: "consumer",
      at: [10.0, 2.7, 2.0, 2.0],
      when: (s) => s.result,
      view: (s) => <Node icon={Database} title="3 of 24" sub="partitions read" t="green" status={{ label: "pruned 21", tone: "green" }} badges={s.result ? [] : undefined} />,
    },
  },
  wires: [
    { from: "src", to: "wh" },
    { from: "wh", to: "dst", label: "sorted by tenant" },
    { from: "dst", to: "query", when: (s) => s.ran },
  ],
  beats: [
    {
      id: "source",
      label: "A source table",
      caption: "In the source table each micro-partition holds a mix of tenants.",
      run: ({ step }) => {
        step(400, (s) => { s.focus = ["src"]; });
        step(800, (s) => { s.src = s.src.map((c) => (hasT4(c.label!) ? { ...c, state: "match" } : c)); });
        step(700, (s) => { s.src = s.src.map((c) => ({ ...c, state: "idle" })); });
      },
    },
    {
      id: "ctas",
      label: "CREATE ... AS SELECT",
      caption: "A standard warehouse runs the statement and writes the rows sorted by the clustering key.",
      run: ({ send, step }) => {
        step(300, (s) => { s.focus = ["src", "wh", "ddl"]; });
        send("src", "wh", "rows", { ms: 700, arrive: (s) => { s.src = s.src.map((c) => ({ ...c, state: "scanned" })); } });
        step(300, (s) => { s.focus = ["wh", "dst", "ddl"]; });
        for (let k = 0; k < 4; k++) {
          step(380, (s) => {
            s.dst = DST_LABELS.slice(0, (k + 1) * 6).map((label, i) => ({ id: `d${i}`, state: "new", label }));
          });
        }
        step(600, (s) => {
          s.dst = s.dst.map((c) => ({ ...c, state: "idle" }));
          s.src = s.src.map((c) => ({ ...c, state: "idle" }));
          s.built = true; s.nods = ["dst"];
        });
      },
    },
    {
      id: "prune",
      label: "Pruning",
      caption: "A filter on tenant_id reads only the micro-partitions whose range includes that tenant.",
      run: ({ send, step }) => {
        step(300, (s) => { s.ran = true; s.focus = ["query", "dst"]; });
        send("query", "dst", "t4", { ms: 700, tone: "teal", request: true });
        step(800, (s) => { s.dst = s.dst.map((c) => ({ ...c, state: c.label === "t4" ? "match" : "pruned" })); });
        step(600, (s) => { s.result = true; s.focus = ["query", "dst", "result"]; s.nods = ["result"]; });
      },
    },
    {
      id: "compare",
      label: "Without clustering",
      caption: "The same filter on the unclustered source would have to read most of its micro-partitions.",
      run: ({ step }) => {
        step(400, (s) => { s.focus = ["src", "dst"]; });
        step(900, (s) => { s.src = s.src.map((c) => ({ ...c, state: hasT4(c.label!) ? "match" : "pruned" })); });
        step(700, (s) => { s.focus = []; });
      },
    },
  ],
});
