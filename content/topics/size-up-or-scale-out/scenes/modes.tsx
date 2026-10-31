import { Database, Users } from "lucide-react";
import { Clusters, Node } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// The two multi-cluster modes, stacked: Maximized (MIN = MAX) starts every
// cluster with the warehouse; Auto-scale (MIN < MAX) follows the load.

type W = { running: number; load: number };
type S = Base & { on: boolean; max: W; auto: W };

export default defineScene<S>({
  id: "ss-modes",
  title: "Maximized and Auto-scale modes",
  seed: 323,
  grid: { cols: 12, rows: 6.8 },
  init: () => ({ on: false, max: { running: 0, load: 0 }, auto: { running: 0, load: 0 } }),
  actors: {
    table: { role: "source", at: [0, 2.2, 2.8, 2.4], view: () => <Node icon={Database} title="ORDERS" sub="table in storage" /> },
    max: {
      role: "flow",
      at: [3.6, 0, 4.8, 3.1],
      view: (s) => <Clusters title="STEADY_WH" sub="Maximized · MIN 3 · MAX 3" min={3} max={3} running={s.max.running} load={s.max.load} />,
    },
    auto: {
      role: "flow",
      at: [3.6, 3.7, 4.8, 3.1],
      view: (s) => <Clusters title="BURSTY_WH" sub="Auto-scale · MIN 1 · MAX 3" min={1} max={3} running={s.auto.running} load={s.auto.load} />,
    },
    a: { role: "consumer", at: [9.0, 0.35, 3.0, 2.4], view: () => <Node icon={Users} title="Steady load" sub="many users all day" /> },
    b: { role: "consumer", at: [9.0, 4.05, 3.0, 2.4], view: () => <Node icon={Users} title="Bursty load" sub="peaks and quiet hours" /> },
  },
  wires: [
    { from: "table", to: "max" },
    { from: "table", to: "auto" },
    { from: "max", to: "a" },
    { from: "auto", to: "b" },
  ],
  beats: [
    {
      id: "maximized",
      label: "Maximized",
      caption: "In Maximized mode, all three clusters start when the warehouse starts.",
      run: ({ step }) => { step(900, (s) => { s.max = { running: 3, load: 0.6 }; s.focus = ["max", "a"]; s.nods = ["max"]; }); },
    },
    {
      id: "auto",
      label: "Auto-scale",
      caption: "In Auto-scale mode, the warehouse starts with its minimum and adds clusters as queries queue.",
      run: ({ step }) => {
        step(600, (s) => { s.auto = { running: 1, load: 0.5 }; s.focus = ["auto", "b"]; });
        step(700, (s) => { s.auto = { running: 3, load: 0.7 }; s.nods = ["auto"]; });
      },
    },
    {
      id: "quiet",
      label: "Quiet period",
      caption: "When load drops, the maximized warehouse keeps every cluster running while the auto-scale one shuts clusters down.",
      run: ({ step }) => {
        step(900, (s) => { s.max = { running: 3, load: 0.15 }; s.auto = { running: 1, load: 0.3 }; s.focus = ["max", "auto"]; });
      },
    },
    {
      id: "choose",
      label: "Which mode",
      caption: "Auto-scale is the recommended mode unless there is a specific need for Maximized.",
      run: ({ step }) => { step(900, (s) => { s.focus = ["auto"]; s.nods = ["auto"]; }); },
    },
  ],
});
