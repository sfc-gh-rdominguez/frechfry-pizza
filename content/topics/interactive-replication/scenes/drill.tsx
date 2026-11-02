import { ClipboardCheck } from "lucide-react";
import { Callout, Timeline } from "@/components/actors";
import { defineScene, type Base, type Tone } from "@/lib/engine/scene";

// A failover drill measures how long the target needs before queries are
// fast. The docs give an XS warehouse roughly 300-400 MB/s of warming, so the
// knob turns table size into an illustrative warming time.

type S = Base & { gb: number; shown: number; cursor?: number; done: boolean };

const STEPS: { label: string; tone: Tone }[] = [
  { label: "promote", tone: "mauve" },
  { label: "first query", tone: "yellow" },
  { label: "cache warm", tone: "green" },
  { label: "fail back", tone: "blue" },
];

const warmMin = (gb: number) => Math.max(1, Math.round((gb * 1024) / 350 / 60));

export default defineScene<S>({
  id: "rp-drill",
  title: "Planning a failover drill",
  seed: 14,
  grid: { cols: 12, rows: 7.5 },
  // A drill timeline and checklist; no data moves in this scene.
  layout: "aside-only",
  knobs: [{ id: "gb", label: "Attached data on an XS warehouse", min: 50, max: 1000, step: 50, value: 200, format: (v) => `${v} GB` }],
  init: (k) => ({ gb: k.gb, shown: 0, done: false }),
  actors: {
    line: {
      role: "aside",
      at: [0, 0.3, 12, 2.8],
      view: (s) => {
        const w = warmMin(s.gb);
        const at = [0, 2, 4 + w, 4 + w + 6];
        const span = at[3] + 4;
        return (
          <Timeline title="Drill timeline (illustrative)" span={span} unit="min" cursor={s.cursor}
                    ticks={STEPS.slice(0, s.shown).map((st, i) => ({ at: at[i], label: st.label, tone: st.tone }))}
                    bands={s.shown >= 3 ? [{ from: 3, to: 4 + w, label: `warming ≈ ${w} min`, tone: "yellow" }] : []} />
        );
      },
    },
    steps: {
      role: "aside",
      at: [0, 3.4, 5.8, 4.0],
      view: (s) => (
        <Callout icon={ClipboardCheck} title="Drill checklist" t="blue">
          <ol style={{ margin: 0, paddingLeft: "1.2em" }}>
            {["Promote the failover group", "Query the replica warehouse", "Record time to warm queries", "Fail back to the original primary"]
              .slice(0, Math.max(1, s.shown)).map((t) => <li key={t}>{t}</li>)}
          </ol>
        </Callout>
      ),
    },
    result: {
      role: "aside",
      at: [6.2, 3.4, 5.8, 3.2],
      when: (s) => s.done,
      view: (s) => (
        <Callout icon={ClipboardCheck} title={`${s.gb} GB → about ${warmMin(s.gb)} min cold`} t="yellow">
          Larger tables take longer; larger warehouses warm faster. A running replica avoids this interval.
        </Callout>
      ),
    },
  },
  wires: [],
  beats: [
    {
      id: "promote",
      label: "Promote",
      caption: "The drill begins by promoting the secondary failover group.",
      run: ({ step }) => { step(800, (s) => { s.shown = 1; s.cursor = 0; s.focus = ["line", "steps"]; }); },
    },
    {
      id: "query",
      label: "Query",
      caption: "Representative tenant queries are sent to the replica warehouse.",
      run: ({ step }) => { step(800, (s) => { s.shown = 2; s.cursor = 2; }); },
    },
    {
      id: "measure",
      label: "Measure warming",
      caption: "The drill records how long queries stay slow while the cache warms.",
      run: ({ step }) => {
        step(500, (s) => { s.shown = 3; });
        for (let k = 1; k <= 4; k++) step(350, (s) => { s.cursor = 3 + ((warmMin(s.gb) + 1) * k) / 4; });
        step(600, (s) => { s.done = true; s.focus = ["line", "result"]; });
      },
    },
    {
      id: "failback",
      label: "Fail back",
      caption: "The original primary is promoted again to end the drill.",
      run: ({ step }) => { step(900, (s) => { s.shown = 4; s.cursor = 4 + warmMin(s.gb) + 6; s.focus = ["line", "steps"]; }); },
    },
  ],
});
