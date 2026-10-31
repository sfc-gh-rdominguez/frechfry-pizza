import { Receipt } from "lucide-react";
import { Callout, CostMeter, Timeline } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// Per-second billing with a 60-second minimum each time a warehouse starts
// or resumes, using the three examples from Warehouse considerations.

type Band = { from: number; to: number; label: string; tone: "green" | "peach"; lane: number };
type S = Base & { bands: Band[]; used: number; billed: number; rule: string; rows: { label: string; value: string }[] };

const run = (from: number, to: number): Band => ({ from, to, label: "running", tone: "green", lane: 0 });
const bill = (from: number, to: number): Band => ({ from, to, label: "billed", tone: "peach", lane: 1 });

export default defineScene<S>({
  id: "wb-minimum",
  title: "Per-second billing with a 60-second minimum",
  seed: 311,
  grid: { cols: 12, rows: 6.4 },
  // A meter over a timeline; nothing produces or consumes data here.
  layout: "aside-only",
  init: () => ({ bands: [], used: 0, billed: 0, rule: "Billed only while running", rows: [] }),
  actors: {
    tl: { role: "aside", at: [0, 0, 12, 2.8], view: (s) => <Timeline title="Running time and billed time (seconds)" span={180} unit="s" ticks={[]} bands={s.bands} /> },
    cost: { role: "aside", at: [0, 3.4, 5.8, 3.0], view: (s) => <CostMeter title="Seconds billed" used={s.used} billed={s.billed} unit="s" rows={s.rows} /> },
    rule: { role: "aside", at: [6.4, 3.4, 5.6, 3.0], view: (s) => <Callout icon={Receipt} title={s.rule} t="peach" /> },
  },
  wires: [],
  beats: [
    {
      id: "rate",
      label: "While running",
      caption: "A suspended warehouse uses no credits; a running one is billed per second at its size's hourly rate.",
      run: ({ step }) => { step(900, (s) => { s.focus = ["tl", "rule"]; }); },
    },
    {
      id: "short",
      label: "30 seconds",
      caption: "A warehouse that runs for 30 seconds is billed for 60 seconds.",
      run: ({ step }) => {
        step(600, (s) => { s.bands = [run(0, 30)]; s.used = 30; s.focus = ["tl", "cost"]; });
        step(800, (s) => { s.bands = [run(0, 30), bill(0, 60)]; s.billed = 60; s.rule = "60-second minimum per start"; s.rows = [{ label: "ran", value: "30 s" }, { label: "billed", value: "60 s" }]; s.nods = ["cost"]; });
      },
    },
    {
      id: "longer",
      label: "61 seconds",
      caption: "Past the first minute, billing is per second: 61 seconds of running is billed as 61 seconds.",
      run: ({ step }) => {
        step(900, (s) => { s.bands = [run(0, 61), bill(0, 61)]; s.used = 61; s.billed = 61; s.rule = "Per second after the first minute"; s.rows = [{ label: "ran", value: "61 s" }, { label: "billed", value: "61 s" }]; s.nods = ["cost"]; });
      },
    },
    {
      id: "restart",
      label: "Restart",
      caption: "Shutting down after 61 seconds and restarting for under a minute is billed 60 + 1 + 60 = 121 seconds.",
      run: ({ step }) => {
        step(600, (s) => { s.bands = [run(0, 61), bill(0, 61), run(100, 130)]; s.used = 91; s.focus = ["tl", "cost", "rule"]; });
        step(900, (s) => {
          s.bands = [run(0, 61), bill(0, 61), run(100, 130), bill(100, 160)]; s.billed = 121; s.rule = "The minimum starts over at each resume";
          s.rows = [{ label: "ran", value: "61 s + 30 s" }, { label: "billed", value: "61 s + 60 s" }]; s.shakes = ["cost"];
        });
      },
    },
  ],
});
