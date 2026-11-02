import { Clusters, CostMeter, Timeline } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// Under auto-scaling each added cluster bills for at least one hour, and it
// stays up until that hour elapses (unless the warehouse is suspended or
// MAX_CLUSTER_COUNT is lowered). A 15-minute spike costs a cluster-hour.

type Band = { from: number; to: number; label: string; tone?: "teal" | "peach" | "overlay" | "red" };
type S = Base & { t: number; running: number; load: number; used: number; billed: number; bands: Band[]; note: string };

const RATE = 1; // illustrative credits per cluster-hour

export default defineScene<S>({
  id: "cs-billing",
  title: "The billing cost of an added cluster",
  seed: 84,
  grid: { cols: 12, rows: 7.0 },
  // Billing for one cluster over time; no data moves in this scene.
  layout: "aside-only",
  init: () => ({ t: 0, running: 1, load: 0.4, used: 0, billed: 0, bands: [], note: "" }),
  actors: {
    wh: { role: "flow", at: [0, 0.2, 5.4, 2.9], view: (s) => <Clusters title="Interactive WH" sub="MIN 1 · MAX 2" min={1} max={2} running={s.running} load={s.load} /> },
    cost: {
      role: "aside",
      at: [6.0, 0.2, 6.0, 4.0],
      view: (s) => <CostMeter title="Cluster C2" used={s.used} billed={s.billed}
                              rows={[{ label: "rate (illustrative)", value: `${RATE} credit / cluster-hour` }]}
                              note={s.note ? { label: s.note, tone: "peach" } : undefined} />,
    },
    tl: { role: "aside", at: [0, 4.5, 12, 2.4], view: (s) => <Timeline title="C2 lifetime" span={90} unit="min" bands={s.bands} cursor={s.t} ticks={[]} /> },
  },
  wires: [],
  beats: [
    {
      id: "spike",
      label: "Spike adds C2",
      caption: "A spike at minute 10 starts a second cluster, and its one-hour minimum begins.",
      run: ({ step }) => {
        step(600, (s) => { s.t = 10; s.load = 0.85; s.focus = ["wh", "tl"]; });
        step(800, (s) => { s.running = 2; s.load = 0.5; s.nods = ["wh"]; s.bands = [{ from: 10, to: 70, label: "1-hour minimum", tone: "overlay" }]; });
      },
    },
    {
      id: "ends",
      label: "Spike ends",
      caption: "The spike lasts 15 minutes; C2 has done 0.25 cluster-hours of useful work.",
      run: ({ step }) => {
        for (const t of [15, 20, 25]) step(450, (s) => { s.t = t; s.used = ((t - 10) / 60) * RATE; s.billed = s.used; });
        step(700, (s) => { s.load = 0.15; s.bands = [{ from: 10, to: 25, label: "busy", tone: "teal" }, { from: 25, to: 70, label: "idle, still up", tone: "overlay" }]; s.focus = ["wh", "cost", "tl"]; });
      },
    },
    {
      id: "hour",
      label: "Billed an hour",
      caption: "C2 stays up and is billed until the hour elapses, so the 15-minute spike bills a full cluster-hour.",
      run: ({ step }) => {
        for (const t of [40, 55, 70]) step(500, (s) => { s.t = t; s.billed = ((t - 10) / 60) * RATE; });
        step(800, (s) => { s.running = 1; s.note = "1.00 billed for 0.25 used"; s.shakes = ["cost"]; s.bands.push({ from: 70, to: 71, label: "", tone: "peach" }); });
      },
    },
    {
      id: "early",
      label: "Earlier exits",
      caption: "Only a warehouse suspend or a lower MAX_CLUSTER_COUNT spins an auto-scaled cluster down before its hour ends.",
      run: ({ step }) => {
        step(1000, (s) => { s.t = 85; s.focus = ["wh", "cost"]; s.nods = ["wh"]; });
      },
    },
  ],
});
