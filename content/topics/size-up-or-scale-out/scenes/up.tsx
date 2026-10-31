import { Database, Search, Zap } from "lucide-react";
import { Node } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// Scaling up: a larger, complex query gains from a larger size; a small,
// basic one does not. Durations are illustrative.

type S = Base & { size: "MEDIUM" | "LARGE"; load: number; big: string; small: string; resized: boolean };

export default defineScene<S>({
  id: "ss-up",
  title: "Scaling up: a larger warehouse size",
  seed: 321,
  grid: { cols: 12, rows: 6.4 },
  init: () => ({ size: "MEDIUM", load: 0, big: "", small: "", resized: false }),
  actors: {
    table: { role: "source", at: [0, 1.8, 2.8, 2.4], view: () => <Node icon={Database} title="ORDERS" sub="large table" /> },
    wh: {
      role: "flow",
      at: [3.6, 1.2, 4.4, 3.6],
      view: (s) => <Node icon={Zap} title="ANALYST_WH" sub="single cluster" t="blue" badges={[{ label: s.size, tone: s.resized ? "blue" : undefined }]}
                         meter={{ value: s.load, label: s.load ? "compute in use" : "idle", tone: s.load > 0.85 ? "peach" : "blue" }} />,
    },
    big: {
      role: "consumer",
      at: [8.8, 0.2, 3.2, 2.6],
      view: (s) => <Node icon={Search} title="Large query" sub="joins, large scans" status={s.big ? { label: s.big, tone: s.big.startsWith("running") ? "yellow" : "green" } : undefined} />,
    },
    small: {
      role: "consumer",
      at: [8.8, 3.6, 3.2, 2.6],
      view: (s) => <Node icon={Search} title="Small query" sub="simple lookup" status={s.small ? { label: s.small, tone: "green" } : undefined} />,
    },
  },
  wires: [
    { from: "table", to: "wh" },
    { from: "wh", to: "big" },
    { from: "wh", to: "small" },
  ],
  beats: [
    {
      id: "slow",
      label: "Slow on Medium",
      caption: "A large, complex query uses all of the Medium warehouse's compute and runs for a long time.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["table", "wh", "big"]; });
        send("big", "wh", "SELECT", { request: true, ms: 550, arrive: (s) => { s.load = 1; s.big = "running · 8 min"; } });
        send("table", "wh", "data", { ms: 800, arrive: (s) => { s.shakes = ["wh"]; } });
      },
    },
    {
      id: "resize",
      label: "Size up",
      caption: "The warehouse is resized to Large, giving each cluster more compute resources.",
      run: ({ step }) => {
        step(900, (s) => { s.size = "LARGE"; s.resized = true; s.load = 0; s.big = "done · 8 min"; s.focus = ["wh"]; s.nods = ["wh"]; });
      },
    },
    {
      id: "faster",
      label: "Faster",
      caption: "Run again on the larger warehouse, the same query finishes sooner.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["table", "wh", "big"]; });
        send("big", "wh", "SELECT", { request: true, ms: 500, arrive: (s) => { s.load = 0.75; s.big = "running · 4 min"; } });
        send("table", "wh", "data", { ms: 550 });
        send("wh", "big", "rows", { ms: 500, tone: "green", arrive: (s) => { s.load = 0; s.big = "done · 4 min"; s.nods = ["big"]; } });
      },
    },
    {
      id: "small",
      label: "Small queries",
      caption: "A small, basic query already runs quickly, and the larger size does not make a significant difference.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["wh", "small"]; });
        send("small", "wh", "SELECT", { request: true, ms: 500, arrive: (s) => { s.load = 0.1; } });
        send("wh", "small", "rows", { ms: 450, tone: "green", arrive: (s) => { s.load = 0; s.small = "1 s on either size"; s.nods = ["small"]; } });
      },
    },
  ],
});
