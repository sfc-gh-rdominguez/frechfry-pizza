import { User, Zap } from "lucide-react";
import { Node, Partitions, type CellState } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// The same rows loaded two ways. Loaded in date order, each micro-partition
// covers a narrow range of months; loaded with months interleaved, every
// micro-partition spans all of them and nothing can be pruned. Synthetic.

type S = Base & { ordered: boolean; mixed: boolean; queried: boolean; natural: boolean };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
const N = 12;

const orderedCells = (s: S) => Array.from({ length: N }, (_, i) => {
  const m = MONTHS[Math.floor(i / 2)];
  return { id: `o${i}`, label: s.ordered ? m : undefined, state: (!s.ordered ? "idle" : !s.queried ? "new" : m === "Mar" ? "match" : "pruned") as CellState };
});
const mixedCells = (s: S) => Array.from({ length: N }, (_, i) => ({
  id: `x${i}`, label: s.mixed ? "all" : undefined, state: (!s.mixed ? "idle" : s.queried ? "scanned" : "new") as CellState,
}));

export default defineScene<S>({
  id: "mp-load-order",
  title: "Load order and natural clustering",
  seed: 304,
  grid: { cols: 12, rows: 7 },
  init: () => ({ ordered: false, mixed: false, queried: false, natural: false }),
  actors: {
    ordered: {
      role: "source",
      at: [0, 0, 5.0, 3.2],
      view: (s) => <Partitions title="Loaded by date" sub={s.queried ? "2 of 12 scanned" : "one month per micro-partition"} cols={6} cells={orderedCells(s)}
                               badges={s.natural ? [{ label: "naturally clustered", tone: "green" }] : undefined} />,
    },
    mixed: {
      role: "source",
      at: [0, 3.6, 5.0, 3.2],
      view: (s) => <Partitions title="Loaded interleaved" sub={s.queried ? "12 of 12 scanned" : "every month in every micro-partition"} cols={6} cells={mixedCells(s)} />,
    },
    wh: { role: "flow", at: [5.9, 2.0, 3.2, 2.8], view: () => <Node icon={Zap} title="QUERY_WH" sub="virtual warehouse" /> },
    user: { role: "consumer", at: [9.7, 2.0, 2.3, 2.8], view: () => <Node icon={User} title="Analyst" sub="March orders" /> },
  },
  wires: [{ from: "ordered", to: "wh" }, { from: "mixed", to: "wh" }, { from: "wh", to: "user" }],
  beats: [
    {
      id: "ordered",
      label: "In date order",
      caption: "Rows loaded in date order fill micro-partitions that each cover a single month.",
      run: ({ step }) => {
        step(900, (s) => { s.ordered = true; s.focus = ["ordered"]; s.nods = ["ordered"]; });
      },
    },
    {
      id: "interleaved",
      label: "Interleaved",
      caption: "The same rows loaded with months interleaved produce micro-partitions whose ranges each span January to June.",
      run: ({ step }) => {
        step(900, (s) => { s.mixed = true; s.focus = ["mixed"]; s.nods = ["mixed"]; });
      },
    },
    {
      id: "query",
      label: "Query both",
      caption: "A March query prunes the first table to two micro-partitions and has to scan all of the second.",
      run: ({ step, sendAll }) => {
        step(300, (s) => { s.focus = ["user", "wh"]; });
        sendAll([{ from: "user", to: "wh", label: "SELECT", request: true }], { ms: 600 });
        step(900, (s) => { s.queried = true; s.focus = ["ordered", "mixed"]; s.shakes = ["mixed"]; });
      },
    },
    {
      id: "natural",
      label: "Natural clustering",
      caption: "Micro-partitions follow the order in which rows are loaded, so loading by date clusters the table by date.",
      run: ({ step }) => {
        step(900, (s) => { s.natural = true; s.focus = ["ordered"]; });
        step(400, (s) => { s.focus = []; });
      },
    },
  ],
});
