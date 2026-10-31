import { Server } from "lucide-react";
import { CostMeter, Node, Timeline } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// One resume, a burst of use, a suspend. The warehouse bills one hour at
// minimum, then per second. The knob sets how long the warehouse is used.

type Band = { from: number; to: number; label: string; tone?: "teal" | "peach" | "overlay" };
type S = Base & { t: number; on: boolean; used: number; billed: number; bands: Band[]; ticks: { at: number; label: string; tone?: "green" | "yellow" }[] };

const RATE = 1; // illustrative credits per hour
const SPAN = 150;
const billFor = (min: number) => (Math.max(60, min) / 60) * RATE;

export default defineScene<S>({
  id: "cm-minimum",
  title: "The one-hour minimum per resume",
  seed: 101,
  grid: { cols: 12, rows: 6.2 },
  knobs: [{ id: "use", label: "Minutes of use", min: 10, max: 120, step: 10, value: 20, format: (v) => `${v} min` }],
  init: () => ({ t: 0, on: false, used: 0, billed: 0, bands: [], ticks: [] }),
  layout: "aside-only",
  actors: {
    wh: {
      role: "flow",
      at: [0, 0.2, 4.6, 2.6],
      view: (s) => <Node icon={Server} title="Interactive WH" sub="single cluster" status={s.on ? { label: "running", tone: "green" } : { label: "suspended", tone: "overlay" }} />,
    },
    cost: {
      role: "aside",
      at: [5.2, 0.2, 6.8, 2.9],
      view: (s) => <CostMeter title="Compute" used={s.used} billed={s.billed}
                              rows={[{ label: "rate (illustrative)", value: `${RATE} credit / hour` }, { label: "unbilled minimum", value: s.billed > s.used ? `${(s.billed - s.used).toFixed(2)}` : "0.00" }]} />,
    },
    tl: { role: "aside", at: [0, 3.7, 12, 2.3], view: (s) => <Timeline title="Billing timeline" span={SPAN} unit="min" ticks={s.ticks} bands={s.bands} cursor={s.t} /> },
  },
  wires: [{ from: "wh", to: "cost" }],
  beats: [
    {
      id: "resume",
      label: "Resume",
      caption: "Resuming the warehouse starts a minimum billable period of one hour.",
      run: ({ step }) => {
        step(500, (s) => { s.focus = ["wh", "tl"]; });
        step(800, (s) => { s.on = true; s.nods = ["wh"]; s.ticks = [{ at: 0, label: "resume", tone: "green" }]; s.bands = [{ from: 0, to: 60, label: "1-hour minimum", tone: "overlay" }]; });
      },
    },
    {
      id: "use",
      label: "In use",
      caption: "Queries run for the configured number of minutes, and the in-use meter grows with them.",
      run: ({ step, knobs }) => {
        const u = knobs.use;
        for (let m = 10; m <= u; m += 10) step(300, (s) => { s.t = m; s.used = (m / 60) * RATE; s.billed = Math.max(s.billed, s.used); s.focus = ["cost", "tl"]; });
        step(500, (s) => { s.bands = [{ from: 0, to: u, label: "in use", tone: "teal" }, ...(u < 60 ? [{ from: u, to: 60, label: "minimum", tone: "overlay" as const }] : [])]; });
      },
    },
    {
      id: "suspend",
      label: "Suspend",
      caption: "After suspension the bill is the larger of one hour and the time used.",
      run: ({ step, knobs }) => {
        const u = knobs.use;
        step(700, (s) => { s.on = false; s.ticks.push({ at: u, label: "suspend", tone: "yellow" }); s.t = Math.max(60, u); s.billed = billFor(u); s.shakes = u < 60 ? ["cost"] : []; s.nods = u >= 60 ? ["cost"] : []; });
        step(600, (s) => { s.focus = ["cost"]; });
      },
    },
    {
      id: "seconds",
      label: "Per second after",
      caption: "Beyond the first hour, billing continues at one-second granularity.",
      run: ({ step, knobs }) => {
        const u = Math.max(knobs.use, 60);
        step(600, (s) => { s.focus = ["tl"]; s.bands = [{ from: 0, to: 60, label: "minimum hour", tone: "peach" }, { from: 60, to: Math.max(u, 61), label: "per second", tone: "teal" }]; });
        step(800, (s) => { s.t = u; s.focus = []; });
      },
    },
  ],
});
