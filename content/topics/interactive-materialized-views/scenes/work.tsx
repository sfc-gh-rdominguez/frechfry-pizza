import { LayoutDashboard } from "lucide-react";
import { Node, Partitions, Query, type CellState } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// The same dashboard request answered two ways: aggregate the base table on
// every request, or read the precomputed rows of the view. Row counts and
// work bars are illustrative.

type Side = { cells: CellState[]; read: number; reqs: number };
type S = Base & { base: Side; mv: Side };

const BASE_CELLS = 24;
const ROWS_PER_CELL = 500;
const MV_ROWS = 3;

const idle = (n: number): Side => ({ cells: Array.from({ length: n }, () => "idle" as CellState), read: 0, reqs: 0 });

function serve(s: S) {
  s.base.cells = s.base.cells.map(() => "scanned");
  s.base.read += BASE_CELLS * ROWS_PER_CELL;
  s.base.reqs++;
  s.mv.cells = s.mv.cells.map(() => "scanned");
  s.mv.read += MV_ROWS;
  s.mv.reqs++;
}

export default defineScene<S>({
  id: "mv-work",
  title: "Aggregating per request and reading the view",
  seed: 73,
  grid: { cols: 12, rows: 6.4 },
  init: () => ({ base: idle(BASE_CELLS), mv: idle(1) }),
  actors: {
    app: { at: [0, 2.2, 2.0, 2.0], view: (s) => <Node icon={LayoutDashboard} title="Dashboard" sub="totals by region" status={s.base.reqs ? { label: `${s.base.reqs} requests`, tone: "blue" } : undefined} /> },
    base: {
      at: [2.8, 0, 4.4, 3.6],
      view: (s) => <Partitions title="orders" sub="GROUP BY on every request" cols={8} cells={s.base.cells.map((c, i) => ({ id: `b${i}`, state: c }))} />,
    },
    mv: {
      at: [2.8, 4.0, 4.4, 2.4],
      view: (s) => <Partitions title="mv_order_summary" sub="3 stored rows" cols={8} cells={s.mv.cells.map((c, i) => ({ id: `m${i}`, state: c, label: "3" }))} />,
    },
    qb: {
      at: [7.8, 0, 4.2, 2.4],
      view: (s) => <Query title="From the base table" sql="SUM(quantity) … GROUP BY region" count={s.base.read} unit="rows read" cost={s.base.reqs ? 0.9 : 0}
                          note={s.base.reqs ? { label: "aggregates each time", tone: "peach" } : undefined} />,
    },
    qm: {
      at: [7.8, 4.0, 4.2, 2.4],
      view: (s) => <Query title="From the view" sql="FROM mv_order_summary" count={s.mv.read} unit="rows read" cost={s.mv.reqs ? 0.08 : 0}
                          note={s.mv.reqs ? { label: "reads stored rows", tone: "green" } : undefined} />,
    },
  },
  wires: [
    { from: "app", to: "base" },
    { from: "app", to: "mv" },
    { from: "base", to: "qb" },
    { from: "mv", to: "qm" },
  ],
  beats: [
    {
      id: "base-agg",
      label: "Aggregate the base",
      caption: "Aggregating the base table reads every detail row to produce three totals.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["app", "base", "qb"]; });
        send("app", "base", "GROUP BY", { ms: 700, arrive: (s) => { s.base.cells = s.base.cells.map(() => "scanned"); s.base.read += BASE_CELLS * ROWS_PER_CELL; s.base.reqs++; } });
        send("base", "qb", "3 rows", { ms: 600, tone: "peach" });
      },
    },
    {
      id: "mv-read",
      label: "Read the view",
      caption: "Reading the view returns the same three totals from three stored rows.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["app", "mv", "qm"]; s.base.cells = s.base.cells.map(() => "idle"); });
        send("app", "mv", "SELECT", { ms: 700, tone: "teal", arrive: (s) => { s.mv.cells = ["scanned"]; s.mv.read += MV_ROWS; s.mv.reqs++; } });
        send("mv", "qm", "3 rows", { ms: 600, tone: "green", arrive: (s) => { s.nods = ["qm"]; } });
      },
    },
    {
      id: "repeat",
      label: "Repeated requests",
      caption: "Over many requests, the difference in rows read grows with each request.",
      run: ({ step, sendAll }) => {
        step(300, (s) => { s.focus = []; });
        for (let i = 0; i < 4; i++) {
          sendAll([{ from: "app", to: "base", label: "req" }, { from: "app", to: "mv", label: "req", tone: "teal" }], { ms: 450, arrive: serve });
          step(250, (s) => { s.base.cells = s.base.cells.map(() => "idle"); s.mv.cells = ["idle"]; });
        }
      },
    },
  ],
});
