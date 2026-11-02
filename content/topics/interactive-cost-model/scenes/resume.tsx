import { Server } from "lucide-react";
import { Callout, CostMeter, Node, Timeline } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// Suspend and resume twice within one hour: each resume starts its own
// one-hour minimum, so the overlapping time is billed twice.

type Band = { from: number; to: number; label: string; tone?: "teal" | "peach" | "overlay" | "red"; lane?: number };
type S = Base & { t: number; on: boolean; used: number; billed: number; bands: Band[]; ticks: { at: number; label: string; tone?: "green" | "yellow" | "red" }[]; guard: boolean };

export default defineScene<S>({
  id: "cm-resume",
  title: "Repeated resumes and the 24-hour auto-suspend",
  seed: 102,
  grid: { cols: 12, rows: 7.5 },
  init: () => ({ t: 0, on: false, used: 0, billed: 0, bands: [], ticks: [], guard: false }),
  layout: "aside-only",
  actors: {
    wh: {
      role: "flow",
      at: [0, 0.2, 4.0, 2.4],
      view: (s) => <Node icon={Server} title="Interactive WH" sub={s.guard ? "AUTO_SUSPEND = 86400" : "manual suspend and resume"}
                         status={s.on ? { label: "running", tone: "green" } : { label: "suspended", tone: "overlay" }} />,
    },
    cost: {
      role: "aside",
      at: [4.6, 0.2, 7.4, 2.6],
      view: (s) => <CostMeter title="Compute (illustrative)" used={s.used} billed={s.billed}
                              note={s.billed > 1.5 ? { label: "two minimum periods", tone: "red" } : undefined} />,
    },
    guard: {
      role: "aside",
      at: [0, 2.85, 6.0, 1.7],
      when: (s) => s.guard,
      view: () => <Callout title="24-hour minimum" t="blue">Prevents frequent suspend/resume cycles.</Callout>,
    },
    tl: { role: "aside", at: [0, 4.8, 12, 2.7], view: (s) => <Timeline title="Two resumes in one hour" span={120} unit="min" ticks={s.ticks} bands={s.bands} cursor={s.t} /> },
  },
  wires: [{ from: "wh", to: "cost" }],
  beats: [
    {
      id: "first",
      label: "First resume",
      caption: "The first resume opens a one-hour minimum period.",
      run: ({ step }) => {
        step(800, (s) => { s.on = true; s.billed = 1; s.ticks = [{ at: 0, label: "resume", tone: "green" }]; s.bands = [{ from: 0, to: 60, label: "period 1", tone: "peach" }]; s.focus = ["wh", "tl", "cost"]; });
        step(600, (s) => { s.t = 15; s.used = 0.25; });
      },
    },
    {
      id: "suspend",
      label: "Suspend early",
      caption: "The warehouse is suspended after 15 minutes, and the first hour is already billed.",
      run: ({ step }) => {
        step(900, (s) => { s.on = false; s.ticks.push({ at: 15, label: "suspend", tone: "yellow" }); s.nods = ["wh"]; });
      },
    },
    {
      id: "again",
      label: "Resume again",
      caption: "A resume at minute 30 starts a second minimum period, overlapping the first.",
      run: ({ step }) => {
        step(600, (s) => { s.t = 30; });
        step(900, (s) => { s.on = true; s.billed = 2; s.ticks.push({ at: 30, label: "resume", tone: "red" }); s.bands.push({ from: 30, to: 90, label: "period 2", tone: "red", lane: 1 }); s.shakes = ["cost"]; });
        step(600, (s) => { s.t = 45; s.used = 0.5; });
      },
    },
    {
      id: "guard",
      label: "24-hour auto-suspend",
      caption: "The minimum AUTO_SUSPEND of 24 hours keeps the warehouse running between bursts instead of cycling.",
      run: ({ step }) => {
        step(900, (s) => { s.guard = true; s.focus = ["wh", "guard"]; s.nods = ["guard"]; });
      },
    },
  ],
});
