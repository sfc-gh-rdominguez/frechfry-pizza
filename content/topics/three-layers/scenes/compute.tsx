import { Database, LayoutDashboard, Workflow, Zap } from "lucide-react";
import { Node } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// Compute: virtual warehouses are independent clusters. Two of them read the
// same table, stored once, for different consumers, and heavy work on one
// leaves the other unaffected. Load figures are illustrative.

type W = { on: boolean; load: number; runs: number };
type S = Base & { a: W; b: W };

const idle = (): W => ({ on: false, load: 0, runs: 0 });
const meter = (w: W) => ({ value: w.load, label: w.on ? "busy" : "suspended", tone: w.load > 0.8 ? ("peach" as const) : ("blue" as const) });

export default defineScene<S>({
  id: "tl-compute",
  title: "Compute: independent virtual warehouses",
  seed: 102,
  grid: { cols: 12, rows: 6 },
  init: () => ({ a: idle(), b: idle() }),
  actors: {
    table: { role: "source", at: [0, 1.6, 3.0, 2.6], view: () => <Node icon={Database} title="ORDERS" sub="stored once, in storage" /> },
    a: { role: "flow", at: [3.8, 0, 4.4, 2.6], view: (s) => <Node icon={Zap} title="REPORTING_WH" sub="virtual warehouse" t={s.a.on ? "blue" : undefined} meter={meter(s.a)} /> },
    b: { role: "flow", at: [3.8, 3.4, 4.4, 2.6], view: (s) => <Node icon={Zap} title="BATCH_WH" sub="virtual warehouse" t={s.b.on ? "mauve" : undefined} meter={meter(s.b)} /> },
    dash: { role: "consumer", at: [9.0, 0, 3.0, 2.6], view: (s) => <Node icon={LayoutDashboard} title="Dashboards" sub="interactive reports" status={s.a.runs ? { label: `${s.a.runs} answered`, tone: "green" } : undefined} /> },
    job: { role: "consumer", at: [9.0, 3.4, 3.0, 2.6], view: (s) => <Node icon={Workflow} title="Nightly job" sub="large aggregation" status={s.b.runs ? { label: "running", tone: "mauve" } : undefined} /> },
  },
  wires: [
    { from: "table", to: "a" },
    { from: "table", to: "b" },
    { from: "a", to: "dash" },
    { from: "b", to: "job" },
  ],
  beats: [
    {
      id: "one",
      label: "One warehouse",
      caption: "The dashboards' queries run on one warehouse, which reads ORDERS from storage.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["table", "a", "dash"]; });
        send("dash", "a", "SELECT", { request: true, ms: 550, arrive: (s) => { s.a.on = true; s.a.load = 0.3; } });
        send("table", "a", "data", { ms: 650 });
        send("a", "dash", "rows", { ms: 550, tone: "green", arrive: (s) => { s.a.runs = 1; s.nods = ["dash"]; } });
      },
    },
    {
      id: "two",
      label: "A second warehouse",
      caption: "A second warehouse reads the same table for a batch job; the data is not copied for it.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["table", "b", "job"]; });
        send("job", "b", "SELECT", { request: true, ms: 550, tone: "mauve", arrive: (s) => { s.b.on = true; s.b.load = 0.4; } });
        send("table", "b", "data", { ms: 650, tone: "mauve", arrive: (s) => { s.b.runs = 1; s.nods = ["b"]; } });
      },
    },
    {
      id: "isolated",
      label: "Isolation",
      caption: "Heavy work on the batch warehouse has no effect on the dashboards' warehouse, because warehouses do not share compute resources.",
      run: ({ step, sendAll }) => {
        step(400, (s) => { s.focus = []; s.b.load = 0.97; s.shakes = []; });
        for (let i = 0; i < 2; i++) {
          sendAll([{ from: "dash", to: "a", label: "SELECT", request: true }, { from: "table", to: "b", label: "data", tone: "mauve" }], { ms: 550 });
          sendAll([{ from: "a", to: "dash", label: "rows", tone: "green" }], { ms: 500, arrive: (s) => { s.a.runs++; s.nods = ["dash"]; } });
        }
        step(500, (s) => { s.focus = ["a", "b"]; });
      },
    },
  ],
});
