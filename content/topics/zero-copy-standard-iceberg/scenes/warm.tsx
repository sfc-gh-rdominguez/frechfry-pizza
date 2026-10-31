import { LayoutDashboard, Zap } from "lucide-react";
import { Checklist, Node, Partitions, type CellState } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// Cache warming after ADD TABLES, in the documented priority order:
// partitions queries need, then newly added partitions, then the rest.
// The remote-read share falls as the cache fills. Illustrative.

type S = Base & { cells: CellState[]; attached: boolean; phase: number; remote: number };

const N = 32;
const QUERIED = [2, 3, 10, 11, 18, 19];
const NEW = [29, 30, 31];

const PRIORITY = ["Partitions needed by queries", "Newly added partitions", "Other partitions of the table"];

export default defineScene<S>({
  id: "zc-warm",
  title: "Attaching a table and warming the cache",
  seed: 62,
  grid: { cols: 12, rows: 6.4 },
  init: () => ({ cells: Array.from({ length: N }, (_, i) => (NEW.includes(i) ? "idle" : "cold")) as CellState[], attached: false, phase: 0, remote: 0 }),
  actors: {
    app: { role: "consumer", at: [9.7, 0.5, 2.3, 2.2], view: () => <Node icon={LayoutDashboard} title="Dashboard" sub="WHERE sale_date > …" /> },
    iwh: {
      role: "flow",
      at: [6.2, 0.5, 2.9, 3.0],
      view: (s) => (
        <Node icon={Zap} title="Interactive WH" sub={s.attached ? "ADD TABLES (orders)" : "orders not attached"} t={s.attached ? "blue" : undefined}
              badges={s.attached ? [{ label: "attached", tone: "green" }] : [{ label: "not attached", tone: "overlay" }]}
              meter={{ value: s.remote, label: "remote reads (query)", tone: s.remote > 0.5 ? "peach" : "teal" }} />
      ),
    },
    parts: {
      role: "source",
      at: [0, 0, 5.6, 4.0],
      view: (s) => (
        <Partitions title="ORDERS" sub="standard table, micro-partitions" cols={8} legend={["cold", "warm", "scanned", "new"]}
                    cells={s.cells.filter((c) => c !== "idle").map((c, i) => ({ id: `p${i}`, state: c }))} />
      ),
    },
    prio: {
      role: "aside",
      at: [0, 4.4, 12, 1.9],
      when: (s) => s.attached,
      view: (s) => (
        <Checklist title="Warming priority"
                   items={PRIORITY.map((p, i) => ({ id: p, mark: `${i + 1}`, label: p, tone: s.phase > i + 1 ? "green" : s.phase === i + 1 ? "blue" : "overlay", dim: s.phase < i + 1 }))} />
      ),
    },
  },
  wires: [
    { from: "parts", to: "iwh" },
    { from: "iwh", to: "app" },
  ],
  beats: [
    {
      id: "unattached",
      label: "Without attaching",
      caption: "A table that is not attached can still be queried, but it is not warmed proactively.",
      run: ({ step, send }) => {
        send("app", "iwh", "query", { ms: 700, request: true });
        send("iwh", "parts", "read", { ms: 700, request: true, arrive: (s) => { for (const q of QUERIED) s.cells[q] = "scanned"; s.remote = 1; s.focus = ["iwh", "parts"]; } });
        step(800, () => {});
      },
    },
    {
      id: "attach",
      label: "ADD TABLES",
      caption: "ADD TABLES attaches the table and starts warming the cache, without blocking queries.",
      run: ({ step }) => {
        step(700, (s) => { s.attached = true; s.phase = 1; s.focus = ["iwh", "prio"]; s.nods = ["iwh"]; for (const q of QUERIED) s.cells[q] = "cold"; });
      },
    },
    {
      id: "queried",
      label: "Queried partitions",
      caption: "Partitions required by user queries are warmed first.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["app", "iwh", "parts", "prio"]; });
        for (const q of QUERIED) step(260, (s) => { s.cells[q] = "warm"; s.remote = Math.max(0, s.remote - 1 / QUERIED.length); });
        send("app", "iwh", "query", { ms: 700, request: true, arrive: (s) => { s.remote = 0; s.nods = ["iwh"]; } });
      },
    },
    {
      id: "new",
      label: "New partitions",
      caption: "Partitions added by ingestion or refresh are warmed next.",
      run: ({ step }) => {
        step(600, (s) => { s.phase = 2; for (const n of NEW) s.cells[n] = "new"; s.focus = ["parts", "prio"]; });
        for (const n of NEW) step(320, (s) => { s.cells[n] = "warm"; });
      },
    },
    {
      id: "rest",
      label: "The rest",
      caption: "The remaining partitions of the attached table are warmed last.",
      run: ({ step }) => {
        step(300, (s) => { s.phase = 3; });
        for (let i = 0; i < N; i += 4) step(220, (s) => { for (let j = i; j < i + 4; j++) if (s.cells[j] === "cold") s.cells[j] = "warm"; });
        step(600, (s) => { s.phase = 4; s.focus = []; });
      },
    },
  ],
});
