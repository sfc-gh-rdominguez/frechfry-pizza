import { User, Zap } from "lucide-react";
import { Callout, Node, Partitions, type CellState } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// A warehouse runs the plan. A statement that needs a warehouse resumes it
// (auto-resume is on by default). The warehouse reads the micro-partitions it
// needs from storage and keeps a cache of that table data while it runs; the
// cache is dropped when the warehouse suspends.

type S = Base & { wh: "suspended" | "running"; read: boolean; cached: boolean; runs: number; fromCache: boolean; dropped: boolean };

const N = 18;
const MATCH = new Set([6, 7, 8]); // the March micro-partitions from the plan

const cells = (s: S) => Array.from({ length: N }, (_, i) => ({
  id: `c${i}`,
  // The cache lives on the warehouse, so a cached read leaves storage untouched
  state: (!MATCH.has(i) ? "pruned" : s.read ? "scanned" : "idle") as CellState,
}));

export default defineScene<S>({
  id: "lq-execute",
  title: "Execution on a warehouse",
  seed: 203,
  grid: { cols: 12, rows: 6.2 },
  init: () => ({ wh: "suspended", read: false, cached: false, runs: 0, fromCache: false, dropped: false }),
  actors: {
    table: { role: "source", at: [0, 0, 4.8, 3.8], view: (s) => <Partitions title="ORDERS" sub="in storage" cols={6} cells={cells(s)} legend={["scanned", "pruned"]} /> },
    wh: {
      role: "flow",
      at: [5.4, 0.4, 3.6, 3.0],
      view: (s) => (
        <Node icon={Zap} title="QUERY_WH" sub="virtual warehouse" t={s.wh === "running" ? "blue" : undefined}
              status={{ label: s.wh, tone: s.wh === "running" ? "green" : "overlay" }}
              badges={[{ label: s.fromCache ? "read from cache" : s.cached ? "cache: March data" : "cache: empty", tone: s.cached ? "teal" : "overlay" }]} />
      ),
    },
    user: { role: "consumer", at: [9.6, 0.4, 2.4, 3.0], view: (s) => <Node icon={User} title="Analyst" sub="runs queries" status={s.runs ? { label: `${s.runs} answered`, tone: "green" } : undefined} /> },
    note: {
      role: "aside",
      at: [0, 4.4, 12, 1.6],
      when: (s) => s.dropped,
      view: () => <Callout title="Suspending drops the cache" t="yellow">After the warehouse resumes, the cache is rebuilt as it processes queries; the first queries may be slower until then.</Callout>,
    },
  },
  wires: [{ from: "table", to: "wh" }, { from: "wh", to: "user" }],
  beats: [
    {
      id: "resume",
      label: "Resume",
      caption: "The warehouse was suspended; a statement that needs it resumes it, because auto-resume is enabled by default.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["wh", "user"]; });
        send("user", "wh", "query", { request: true, ms: 700, arrive: (s) => { s.wh = "running"; s.nods = ["wh"]; } });
      },
    },
    {
      id: "read",
      label: "Read",
      caption: "The warehouse reads only the three micro-partitions the plan needs, and caches that table data locally.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["table", "wh"]; });
        send("wh", "table", "read", { request: true, ms: 550 });
        send("table", "wh", "3 micro-partitions", { ms: 800, arrive: (s) => { s.read = true; s.cached = true; s.nods = ["wh"]; } });
      },
    },
    {
      id: "answer",
      label: "Answer",
      caption: "It computes the result and returns it to the user.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["wh", "user"]; });
        send("wh", "user", "result", { ms: 650, tone: "green", arrive: (s) => { s.runs = 1; s.nods = ["user"]; } });
      },
    },
    {
      id: "again",
      label: "From the cache",
      caption: "A later query that needs the same March data can read it from the warehouse's cache instead of from storage.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["wh", "user"]; s.read = false; });
        send("user", "wh", "another query", { request: true, ms: 650, arrive: (s) => { s.fromCache = true; s.nods = ["wh"]; } });
        send("wh", "user", "result", { ms: 600, tone: "green", arrive: (s) => { s.runs = 2; } });
      },
    },
    {
      id: "suspend",
      label: "Suspend",
      caption: "When the warehouse suspends, its cache is dropped.",
      run: ({ step }) => {
        step(900, (s) => { s.wh = "suspended"; s.cached = false; s.fromCache = false; s.dropped = true; s.focus = ["wh", "note"]; });
        step(500, (s) => { s.focus = []; });
      },
    },
  ],
});
