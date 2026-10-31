import { Database, Users } from "lucide-react";
import { Clusters, Node } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// The two scaling policies for auto-scale mode, stacked under the same
// burst of queries. Standard starts clusters to avoid queuing; Economy
// starts one only for enough sustained load. Counts are illustrative.

type W = { running: number; load: number; queued: number };
type S = Base & { std: W; eco: W };

export default defineScene<S>({
  id: "ss-policy",
  title: "Standard and Economy scaling policies",
  seed: 324,
  grid: { cols: 12, rows: 6.8 },
  init: () => ({ std: { running: 1, load: 0.4, queued: 0 }, eco: { running: 1, load: 0.4, queued: 0 } }),
  actors: {
    table: { role: "source", at: [0, 2.2, 2.8, 2.4], view: () => <Node icon={Database} title="ORDERS" sub="table in storage" /> },
    std: {
      role: "flow",
      at: [3.6, 0, 4.8, 3.1],
      view: (s) => <Clusters title="STD_WH" sub="SCALING_POLICY = STANDARD" min={1} max={3} running={s.std.running} load={s.std.load} queued={s.std.queued} />,
    },
    eco: {
      role: "flow",
      at: [3.6, 3.7, 4.8, 3.1],
      view: (s) => <Clusters title="ECO_WH" sub="SCALING_POLICY = ECONOMY" min={1} max={3} running={s.eco.running} load={s.eco.load} queued={s.eco.queued} />,
    },
    a: { role: "consumer", at: [9.0, 0.35, 3.0, 2.4], view: (s) => <Node icon={Users} title="Users" sub="same burst" status={s.std.queued ? { label: "waiting", tone: "yellow" } : undefined} /> },
    b: { role: "consumer", at: [9.0, 4.05, 3.0, 2.4], view: (s) => <Node icon={Users} title="Users" sub="same burst" status={s.eco.queued ? { label: "waiting", tone: "yellow" } : undefined} /> },
  },
  wires: [
    { from: "table", to: "std" },
    { from: "table", to: "eco" },
    { from: "std", to: "a" },
    { from: "eco", to: "b" },
  ],
  beats: [
    {
      id: "burst",
      label: "A burst",
      caption: "Under the same burst, Standard starts a cluster as soon as queries queue, while Economy keeps its running cluster fully loaded and lets queries wait.",
      run: ({ step, sendAll }) => {
        sendAll([{ from: "a", to: "std", label: "SELECTs", request: true }, { from: "b", to: "eco", label: "SELECTs", request: true }], { ms: 600,
          arrive: (s) => { s.std = { running: 1, load: 0.98, queued: 5 }; s.eco = { running: 1, load: 0.98, queued: 5 }; } });
        step(800, (s) => { s.std = { running: 2, load: 0.7, queued: 0 }; s.eco = { running: 1, load: 1, queued: 6 }; s.nods = ["std"]; s.shakes = ["eco"]; });
      },
    },
    {
      id: "sustained",
      label: "Sustained load",
      caption: "Economy starts a cluster only once it estimates enough load to keep that cluster busy for at least 6 minutes.",
      run: ({ step }) => {
        step(900, (s) => { s.std = { running: 3, load: 0.6, queued: 0 }; s.eco = { running: 2, load: 0.9, queued: 0 }; s.focus = ["eco", "b"]; s.nods = ["eco"]; });
      },
    },
    {
      id: "shrink",
      label: "Shutting down",
      caption: "As load falls, both policies shut down lightly loaded clusters after their running queries finish.",
      run: ({ step }) => {
        step(800, (s) => { s.std = { running: 2, load: 0.3, queued: 0 }; s.eco = { running: 1, load: 0.6, queued: 0 }; s.focus = ["std", "eco"]; });
        step(700, (s) => { s.std = { running: 1, load: 0.4, queued: 0 }; });
      },
    },
  ],
});
