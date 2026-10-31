import { User, Zap } from "lucide-react";
import { Callout, Node, Partitions, type CellState } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// The size of the warehouse cache is determined by the warehouse's compute
// resources. Capacities here are illustrative (in micro-partitions); the docs
// describe the relationship, not how the cache chooses what to keep.

const SIZES = ["X-Small", "Small", "Medium", "Large"];
const N = 24;
const READ = 12; // micro-partitions the queries need

type S = Base & { size: number; cap: number; read: boolean; cached: number; fromCache: number; runs: number };

const cells = (s: S) => Array.from({ length: N }, (_, i) => ({
  id: `c${i}`,
  state: (i >= READ ? "pruned" : i < s.cached ? "warm" : s.read ? "cold" : "idle") as CellState,
}));

export default defineScene<S>({
  id: "rc-size",
  title: "Cache size follows warehouse size",
  seed: 402,
  grid: { cols: 12, rows: 6.6 },
  knobs: [{ id: "size", label: "Warehouse size", min: 0, max: 3, step: 1, value: 1, format: (v: number) => SIZES[v] }],
  init: (k) => ({ size: k.size, cap: 3 * 2 ** k.size, read: false, cached: 0, fromCache: 0, runs: 0 }),
  actors: {
    table: { role: "source", at: [0, 0, 4.6, 4.2], view: (s) => <Partitions title="ORDERS" sub="12 micro-partitions needed" cols={6} cells={cells(s)} legend={["warm", "cold", "pruned"]} /> },
    wh: {
      role: "flow",
      at: [5.2, 0.4, 3.4, 3.0],
      view: (s) => <Node icon={Zap} title="QUERY_WH" sub={SIZES[s.size]} t={s.runs ? "blue" : undefined}
        meter={{ value: s.cached / s.cap, label: `cache ${s.cached}/${s.cap}`, tone: "teal" }}
        badges={s.runs > 1 ? [{ label: `${s.fromCache} from cache`, tone: "teal" }] : undefined} />,
    },
    user: { role: "consumer", at: [9.2, 0.4, 2.8, 3.0], view: (s) => <Node icon={User} title="BI dashboard" sub="similar queries" status={s.runs ? { label: `${s.runs} answered`, tone: "green" } : undefined} /> },
    note: {
      role: "aside",
      at: [0, 4.8, 12, 1.6],
      view: () => <Callout title="Larger warehouse, larger cache" t="overlay">More compute resources mean a larger cache. Larger is not necessarily faster for small, simple queries.</Callout>,
    },
  },
  wires: [{ from: "table", to: "wh" }, { from: "wh", to: "user" }],
  beats: [
    {
      id: "first",
      label: "First query",
      caption: "The first query reads its micro-partitions from storage, and the warehouse caches table data up to its cache's size.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["table", "wh"]; });
        send("user", "wh", "query", { request: true, ms: 550 });
        send("table", "wh", "12 micro-partitions", { ms: 800, arrive: (s) => { s.read = true; s.cached = Math.min(s.cap, READ); s.nods = ["wh"]; } });
        send("wh", "user", "result", { ms: 500, tone: "green", arrive: (s) => { s.runs = 1; } });
      },
    },
    {
      id: "again",
      label: "Similar query",
      caption: "A similar query reads what is cached from the warehouse and the rest from storage.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["table", "wh", "user"]; s.fromCache = s.cached; });
        send("user", "wh", "similar query", { request: true, ms: 550 });
        send("table", "wh", "the rest", { ms: 600, ghost: false });
        send("wh", "user", "result", { ms: 500, tone: "green", arrive: (s) => { s.runs = 2; s.nods = ["wh"]; } });
      },
    },
    {
      id: "size",
      label: "Warehouse size",
      caption: "The cache's size is set by the warehouse's compute resources, so a larger warehouse has a larger cache.",
      run: ({ step }) => {
        step(900, (s) => { s.focus = ["wh", "note"]; });
        step(400, (s) => { s.focus = []; });
      },
    },
  ],
});
