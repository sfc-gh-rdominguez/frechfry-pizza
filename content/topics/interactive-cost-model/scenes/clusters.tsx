import { Clusters, CostMeter, Timeline } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// A spike adds two clusters. Each has its own one-hour minimum; both stay up
// until their hour elapses, unless MAX_CLUSTER_COUNT is lowered (or the
// warehouse is suspended), which spins them down earlier.

type Band = { from: number; to: number; label: string; tone?: "teal" | "peach" | "overlay" | "red" | "blue"; lane?: number };
type S = Base & { early: boolean; t: number; running: number; max: number; load: number; billed: number; used: number; bands: Band[] };

export default defineScene<S>({
  id: "cm-clusters",
  title: "Minimums for auto-scaled clusters",
  seed: 103,
  grid: { cols: 12, rows: 6.6 },
  init: () => ({ early: false, t: 0, running: 1, max: 3, load: 0.4, billed: 0, used: 0, bands: [{ from: 0, to: 90, label: "C1 (base)", tone: "blue", lane: 0 }] }),
  layout: "aside-only",
  actors: {
    wh: { role: "flow", at: [0, 0.1, 5.6, 2.7], view: (s) => <Clusters title="Interactive WH" sub={`MIN 1 · MAX_CLUSTER_COUNT = ${s.max}`} min={1} max={3} running={s.running} load={s.load} /> },
    cost: {
      role: "aside",
      at: [6.2, 0.1, 5.8, 2.7],
      view: (s) => <CostMeter title="C2 + C3 (illustrative)" used={s.used} billed={s.billed}
                              rows={[{ label: "cluster-hours billed", value: s.billed.toFixed(2) }]}
                              note={s.early ? { label: "early spin-down not modelled", tone: "overlay" } : undefined} />,
    },
    tl: { role: "aside", at: [0, 3.2, 12, 3.3], view: (s) => <Timeline title="Cluster lifetimes" span={90} unit="min" ticks={[]} bands={s.bands} cursor={s.t} /> },
  },
  wires: [],
  beats: [
    {
      id: "spike",
      label: "Two clusters added",
      caption: "A spike at minute 10 adds C2 and then C3, each with its own one-hour minimum.",
      run: ({ step }) => {
        step(500, (s) => { s.t = 10; s.load = 0.9; s.focus = ["wh", "tl"]; });
        step(700, (s) => { s.running = 2; s.load = 0.7; s.nods = ["wh"]; s.bands.push({ from: 10, to: 70, label: "C2 minimum", tone: "peach", lane: 1 }); });
        step(700, (s) => { s.t = 12; s.running = 3; s.load = 0.55; s.nods = ["wh"]; s.bands.push({ from: 12, to: 72, label: "C3 minimum", tone: "peach", lane: 2 }); });
      },
    },
    {
      id: "idle",
      label: "Spike passes",
      caption: "The spike ends at minute 25, but both added clusters stay up because their hours have not elapsed.",
      run: ({ step }) => {
        for (const t of [18, 25]) step(450, (s) => { s.t = t; s.used = ((t - 10) + (t - 12)) / 60; s.billed = s.used; });
        step(700, (s) => { s.load = 0.1; s.t = 35; s.billed = (25 + 23) / 60; s.focus = ["wh", "cost"]; });
      },
    },
    {
      id: "elapse",
      label: "Hours elapse",
      caption: "Each cluster shuts down only after its own minimum ends, so the spike bills two cluster-hours.",
      run: ({ step }) => {
        step(600, (s) => { s.t = 70; s.billed = 1.67; s.running = 2; });
        step(600, (s) => { s.t = 72; s.billed = 2; s.running = 1; s.shakes = ["cost"]; });
      },
    },
    {
      id: "lower",
      label: "Lowering the maximum",
      caption: "Lowering MAX_CLUSTER_COUNT, or suspending the warehouse, spins added clusters down before their hour ends.",
      run: ({ step }) => {
        step(500, (s) => { s.early = true; s.t = 10; s.running = 3; s.max = 3; s.load = 0.5;
          s.bands = [{ from: 0, to: 90, label: "C1 (base)", tone: "blue", lane: 0 }, { from: 10, to: 30, label: "C2 spun down", tone: "peach", lane: 1 }, { from: 12, to: 30, label: "C3 spun down", tone: "peach", lane: 2 }]; s.focus = ["wh", "tl"]; });
        step(900, (s) => { s.t = 30; s.max = 1; s.running = 1; s.nods = ["wh"]; });
      },
    },
  ],
});
