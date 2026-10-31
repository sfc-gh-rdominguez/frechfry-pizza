import { User, Zap } from "lucide-react";
import { Callout, Node, Partitions, type CellState } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// The warehouse cache is lost in two ways: suspending drops all of it, and
// decreasing the size of a running warehouse drops the cache associated with
// the compute resources removed. Amounts are illustrative.

const N = 18;
type S = Base & { size: string; state: "running" | "suspended"; cached: number; slow: boolean; note: "" | "resize" | "suspend" | "resume" };

const cells = (s: S) => Array.from({ length: N }, (_, i) => ({ id: `c${i}`, state: (i < 12 ? (i < s.cached ? "warm" : "cold") : "pruned") as CellState }));
const NOTES = {
  resize: ["Downsizing drops part of the cache", "The cache associated with the removed compute resources is dropped."],
  suspend: ["Suspending drops the cache", "The suspended warehouse consumes no credits, and keeps no cache."],
  resume: ["The cache is rebuilt", "After resuming, the first queries may be slower; the cache is rebuilt as queries run."],
} as const;

export default defineScene<S>({
  id: "cc-wh",
  title: "What drops the warehouse cache",
  seed: 503,
  grid: { cols: 12, rows: 6.2 },
  init: () => ({ size: "Large", state: "running", cached: 12, slow: false, note: "" }),
  actors: {
    table: { role: "source", at: [0, 0, 4.6, 3.8], view: (s) => <Partitions title="ORDERS" sub="data the queries use" cols={6} cells={cells(s)} legend={["warm", "cold"]} /> },
    wh: {
      role: "flow",
      at: [5.2, 0.4, 3.4, 3.0],
      view: (s) => <Node icon={Zap} title="QUERY_WH" sub={s.size} t={s.state === "running" ? "blue" : undefined}
        status={{ label: s.state, tone: s.state === "running" ? "green" : "overlay" }}
        meter={{ value: s.cached / 12, label: "cached table data", tone: "teal" }} />,
    },
    user: { role: "consumer", at: [9.2, 0.4, 2.8, 3.0], view: (s) => <Node icon={User} title="BI dashboard" sub="similar queries" status={s.slow ? { label: "slower first", tone: "yellow" } : undefined} /> },
    note: {
      role: "aside",
      at: [0, 4.4, 12, 1.6],
      when: (s) => !!s.note,
      view: (s) => s.note ? <Callout title={NOTES[s.note][0]} t="yellow">{NOTES[s.note][1]}</Callout> : null,
    },
  },
  wires: [{ from: "table", to: "wh" }, { from: "wh", to: "user" }],
  beats: [
    {
      id: "warm",
      label: "Warm",
      caption: "A running Large warehouse has cached the table data its similar queries use.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["wh", "user"]; });
        send("user", "wh", "query", { request: true, ms: 550 });
        send("wh", "user", "from cache", { ms: 550, tone: "green", arrive: (s) => { s.nods = ["wh"]; } });
      },
    },
    {
      id: "resize",
      label: "Size down",
      caption: "Decreasing the warehouse to Medium removes compute resources, and the cache associated with them is dropped.",
      run: ({ step }) => {
        step(1000, (s) => { s.size = "Medium"; s.cached = 6; s.note = "resize"; s.focus = ["table", "wh", "note"]; s.shakes = ["wh"]; });
      },
    },
    {
      id: "suspend",
      label: "Suspend",
      caption: "Suspending the warehouse drops the rest of its cache.",
      run: ({ step }) => {
        step(1000, (s) => { s.state = "suspended"; s.cached = 0; s.note = "suspend"; s.focus = ["table", "wh", "note"]; });
      },
    },
    {
      id: "resume",
      label: "Resume",
      caption: "After resuming, the first queries read from storage and may be slower while the cache is rebuilt.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["table", "wh", "user"]; s.note = "resume"; });
        send("user", "wh", "query", { request: true, ms: 550, arrive: (s) => { s.state = "running"; } });
        send("table", "wh", "from storage", { ms: 700, arrive: (s) => { s.cached = 4; } });
        send("wh", "user", "result", { ms: 500, tone: "green", arrive: (s) => { s.slow = true; s.focus = []; } });
      },
    },
  ],
});
