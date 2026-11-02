import { Database, FlaskConical } from "lucide-react";
import { Callout, Node, Partitions, Timeline, type CellState } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// After a resume, attached tables warm into the local cache. Queries that
// arrive before warming finishes read from remote storage and show high
// latency. Benchmarks should wait for warming before measuring.

type S = Base & { warm: number; t: number; ticks: { at: number; label: string; tone?: "red" | "green" | "yellow" | "blue" }[]; rules: boolean; resumed: boolean };

const N = 16;

export default defineScene<S>({
  id: "pf-warm",
  title: "Cache warming and benchmarks",
  seed: 94,
  grid: { cols: 12, rows: 7.0 },
  init: () => ({ warm: 0, t: 0, ticks: [], rules: false, resumed: false }),
  actors: {
    storage: { role: "source", at: [0, 0.2, 2.4, 3.4], view: () => <Node icon={Database} title="Remote storage" sub="attached tables" /> },
    cache: {
      role: "flow",
      at: [3.0, 0.2, 4.0, 3.4],
      view: (s) => <Partitions title="Local data cache" sub={s.resumed ? (s.warm >= N ? "warming complete" : "warming attached tables") : "suspended"} cols={8}
                               cells={Array.from({ length: N }, (_, i) => ({ id: `w${i}`, state: (i < s.warm ? "warm" : "cold") as CellState }))} legend={["warm", "cold"]} />,
    },
    bench: {
      role: "consumer",
      at: [7.6, 0.2, 4.4, 1.9],
      view: (s) => <Node icon={FlaskConical} title="Benchmark run" sub={s.t === 0 ? "not started" : `${s.ticks.length} queries sampled`}
                         status={s.ticks.length ? (s.warm >= N ? { label: "steady latency", tone: "green" } : { label: "high tail latency", tone: "red" }) : undefined} />,
    },
    rules: {
      role: "aside",
      at: [7.6, 2.4, 4.4, 2.1],
      when: (s) => s.rules,
      view: () => <Callout title="USE_CACHED_RESULT = FALSE" t="blue">Measure the table cache, not the result cache.</Callout>,
    },
    tl: { role: "aside", at: [0, 4.8, 12, 2.1], view: (s) => <Timeline title="Query latency after resume" span={30} unit="min" ticks={s.ticks} cursor={s.t}
                                                       bands={s.resumed ? [{ from: 0, to: 12, label: "warming", tone: "yellow" }] : []} /> },
  },
  wires: [{ from: "storage", to: "cache" }, { from: "cache", to: "bench" }],
  beats: [
    {
      id: "resume",
      label: "Resume",
      caption: "Immediately after a resume, the cache is empty and the attached tables begin to warm.",
      run: ({ step }) => {
        step(500, (s) => { s.focus = ["cache"]; });
        step(800, (s) => { s.resumed = true; s.warm = 1; s.nods = ["cache"]; });
      },
    },
    {
      id: "early",
      label: "Measuring too soon",
      caption: "Queries measured during warming read from remote storage, so their latency is high and uneven.",
      run: ({ step, send }) => {
        for (const [t, w] of [[1, 2], [3, 4], [5, 6]] as const) {
          send("bench", "cache", "q", { request: true, tone: "red", arrive: (s) => { s.t = t; s.warm = w; s.ticks.push({ at: t, label: "slow", tone: "red" }); s.shakes = ["bench"]; } });
        }
      },
    },
    {
      id: "warmed",
      label: "Warming completes",
      caption: "Once warming has finished, the same queries read from the local cache.",
      run: ({ step, send }) => {
        for (const w of [9, 12, 14, N]) step(350, (s) => { s.warm = w; s.t = Math.min(12, s.t + 2); });
        for (const t of [16, 20, 24]) {
          send("bench", "cache", "q", { request: true, tone: "green", arrive: (s) => { s.t = t; s.ticks.push({ at: t, label: "fast", tone: "green" }); s.nods = ["bench"]; } });
        }
      },
    },
    {
      id: "rules",
      label: "Fair comparisons",
      caption: "A consistent benchmark turns off the result cache and runs each table type's tests separately.",
      run: ({ step }) => {
        step(900, (s) => { s.rules = true; s.focus = ["bench", "rules"]; });
        step(700, (s) => { s.t = 30; });
      },
    },
  ],
});
