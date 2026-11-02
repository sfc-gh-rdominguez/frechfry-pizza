import { Warehouse, Zap } from "lucide-react";
import { Clusters, CostMeter, Node, Timeline } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// The warehouse settings, built up one at a time: size, fallback,
// cluster bounds, a scheduled minimum, and what the meter bills.

type S = Base & { size: string; fallback: boolean; min: number; max: number; running: number; load: number; sched: boolean; cost: boolean };

export default defineScene<S>({
  id: "cd-warehouse",
  title: "Choosing warehouse configuration",
  seed: 24,
  grid: { cols: 12, rows: 9.6 },
  // One warehouse's settings; nothing produces or consumes data here.
  layout: "aside-only",
  init: () => ({ size: "", fallback: false, min: 1, max: 1, running: 1, load: 0.3, sched: false, cost: false }),
  actors: {
    iwh: {
      role: "flow",
      at: [0, 1.2, 3.4, 2.9],
      view: (s) => <Node icon={Zap} title="FEED_IWH" sub="interactive warehouse" t={s.size ? "blue" : undefined}
                         badges={[...(s.size ? [{ label: `SIZE ${s.size}` }] : []), ...(s.fallback ? [{ label: "fallback set", tone: "peach" as const }] : [])]} />,
    },
    fb: {
      role: "flow",
      at: [4.0, 3.95, 3.9, 2.4],
      view: (s) => <Node icon={Warehouse} title="Fallback" sub="standard, same size or larger" t={s.fallback ? "peach" : "overlay"}
                         status={s.fallback ? { label: "queries over 5s", tone: "peach" } : undefined} />,
    },
    clusters: {
      role: "flow",
      at: [4.0, 0.1, 3.8, 3.65],
      view: (s) => <Clusters title="Clusters" sub={`MIN ${s.min} · MAX ${s.max}`} min={s.min} max={s.max} running={s.running} load={s.load} />,
    },
    sched: {
      role: "aside",
      at: [0, 6.55, 6.1, 2.9],
      when: (s) => s.sched,
      view: () => (
        <Timeline title="Scheduled MIN_CLUSTER_COUNT (task, illustrative hours)" span={24} unit="h"
                  ticks={[{ at: 8, label: "scale out", tone: "green" }, { at: 20, label: "scale in", tone: "blue" }]}
                  bands={[{ from: 8, to: 20, label: "MIN 10", tone: "green" }]} />
      ),
    },
    cost: {
      role: "aside",
      at: [6.3, 6.4, 5.7, 3.1],
      when: (s) => s.cost,
      view: (s) => <CostMeter title="Billing" used={s.running * 0.7} billed={s.running} unit="cluster-hours"
                              note={{ label: "1-hour minimum per resume", tone: "peach" }} />,
    },
  },
  wires: [{ from: "iwh", to: "fb", dashed: true }, { from: "iwh", to: "clusters" }],
  beats: [
    {
      id: "size",
      label: "Size",
      caption: "The warehouse is created at a size; larger sizes also warm the cache faster.",
      run: ({ step }) => { step(800, (s) => { s.size = "XSMALL"; s.focus = ["iwh"]; s.nods = ["iwh"]; }); },
    },
    {
      id: "fallback",
      label: "Fallback",
      caption: "A fallback warehouse re-runs any query that exceeds the 5-second limit.",
      run: ({ step, send }) => {
        step(400, (s) => { s.fallback = true; s.focus = ["iwh", "fb"]; });
        send("iwh", "fb", "retry > 5s", { ms: 800, tone: "peach", arrive: (s) => { s.nods = ["fb"]; } });
      },
    },
    {
      id: "clusters",
      label: "Cluster bounds",
      caption: "MIN_CLUSTER_COUNT covers base concurrency and MAX_CLUSTER_COUNT absorbs spikes.",
      run: ({ step }) => {
        step(500, (s) => { s.min = 2; s.max = 10; s.running = 2; s.focus = ["clusters"]; });
        step(500, (s) => { s.load = 0.95; s.shakes = ["clusters"]; });
        for (const r of [4, 6]) step(450, (s) => { s.running = r; s.load = 0.6; });
      },
    },
    {
      id: "schedule",
      label: "Scheduled scaling",
      caption: "Tasks raise the minimum before a known surge so clusters warm in advance, and lower it afterwards.",
      run: ({ step }) => {
        step(500, (s) => { s.sched = true; s.focus = ["clusters", "sched"]; });
        step(700, (s) => { s.min = 10; s.running = 10; s.load = 0.4; s.nods = ["clusters"]; });
      },
    },
    {
      id: "cost",
      label: "Cost model",
      caption: "Running clusters are billed with a one-hour minimum, so each resume and scale-out has a floor.",
      run: ({ step }) => { step(900, (s) => { s.cost = true; s.focus = ["clusters", "cost"]; }); },
    },
  ],
});
