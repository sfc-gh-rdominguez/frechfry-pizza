import { Server, Users } from "lucide-react";
import { Node, Partitions, type CellState } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// A year of data, one cell per ~2 weeks. Queries mostly touch the last few
// cells (the working set). The warehouse's local cache should hold the
// working set, not the whole table. Too many attached tables evict each other.

type S = Base & { size: string; cache: number; working: boolean; read: boolean; extra: boolean };

const N = 26;
const WORK = 3; // cells in the working set

const SIZES: Record<string, string> = { XSMALL: "≈350 GB", SMALL: "≈600 GB", MEDIUM: "≈1.2 TB", LARGE: "≈2.5 TB" };

function cells(s: S, n = N, work = WORK, cacheCells = s.cache) {
  return Array.from({ length: n }, (_, i) => {
    const inWork = i >= n - work;
    const cached = i >= n - cacheCells;
    let state: CellState = "idle";
    if (s.working) state = inWork ? (s.read ? (cached ? "warm" : "cold") : "match") : cached ? "warm" : "idle";
    return { id: `c${i}`, state };
  });
}

export default defineScene<S>({
  id: "pf-sizing",
  title: "Sizing for the working set",
  seed: 93,
  grid: { cols: 12, rows: 6.2 },
  init: () => ({ size: "XSMALL", cache: 1, working: false, read: false, extra: false }),
  actors: {
    table: {
      role: "source",
      at: [0, 0.2, 5.4, 3.2],
      view: (s) => <Partitions title="sales (1 year)" sub={s.working ? "recent rows form the working set" : "most queries touch recent data"} cols={13} cells={cells(s)}
                               legend={s.read ? ["warm", "cold"] : ["match", "idle"]} />,
    },
    other: {
      role: "source",
      at: [0, 3.8, 5.4, 2.2],
      when: (s) => s.extra,
      view: (s) => <Partitions title="attached: events, logs" sub="competing for the same cache" cols={13}
                               cells={Array.from({ length: 13 }, (_, i) => ({ id: `o${i}`, state: (i % 2 ? "cold" : "warm") as CellState }))} />,
    },
    wh: {
      role: "flow",
      at: [6.0, 0.2, 3.2, 3.2],
      view: (s) => <Node icon={Server} title={`Interactive WH · ${s.size}`} sub={`local cache ${SIZES[s.size]}`}
                         meter={{ value: Math.min(1, s.cache / WORK), label: s.cache >= WORK ? "working set fits" : "working set exceeds cache", tone: s.cache >= WORK ? "green" : "red" }}
                         status={s.read ? (s.cache >= WORK && !s.extra ? { label: "local reads", tone: "green" } : { label: "remote reads", tone: "red" }) : undefined} />,
    },
    app: { role: "consumer", at: [9.8, 0.2, 2.2, 3.2], view: () => <Node icon={Users} title="Queries" sub="recent-data filters" /> },
  },
  wires: [{ from: "table", to: "wh" }, { from: "other", to: "wh", when: (s) => s.extra }, { from: "wh", to: "app" }],
  beats: [
    {
      id: "working",
      label: "Working set",
      caption: "Most queries touch only the most recent weeks, which form the working set.",
      run: ({ step }) => { step(400, (s) => { s.focus = ["table"]; }); step(900, (s) => { s.working = true; s.nods = ["table"]; }); },
    },
    {
      id: "small",
      label: "Cache too small",
      caption: "The XSMALL cache holds only part of the working set, so queries read the rest from remote storage.",
      run: ({ step }) => {
        step(500, (s) => { s.focus = ["wh", "table"]; });
        step(900, (s) => { s.read = true; s.shakes = ["wh"]; });
      },
    },
    {
      id: "fits",
      label: "Larger size",
      caption: "A larger warehouse has a cache that holds the whole working set, without holding the whole table.",
      run: ({ step }) => {
        step(500, (s) => { s.size = "SMALL"; s.cache = 2; });
        step(700, (s) => { s.size = "MEDIUM"; s.cache = 3; s.nods = ["wh"]; });
        step(700, (s) => { s.focus = []; });
      },
    },
    {
      id: "attached",
      label: "Too many tables",
      caption: "When attached tables far exceed the cache, different query patterns evict each other's data and remote reads persist.",
      run: ({ step }) => {
        step(600, (s) => { s.extra = true; s.focus = ["wh", "other", "table"]; });
        step(900, (s) => { s.cache = 1; s.shakes = ["wh"]; });
      },
    },
  ],
});
