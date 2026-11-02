import { Ban, Warehouse, Zap } from "lucide-react";
import { Callout, Node, Timeline } from "@/components/actors";
import { defineScene, type Base, type Tone } from "@/lib/engine/scene";

// What fits: short queries finish well inside the fixed 5-second limit. A
// long scan crosses it and is re-run on a standard fallback warehouse.
// Stored procedure calls are not accepted at all.

type Tick = { at: number; label: string; tone?: Tone };
type S = Base & { ticks: Tick[]; cursor?: number; iwh: "idle" | "running" | "timeout"; fallback: boolean; call: boolean };

export default defineScene<S>({
  id: "wi-fit",
  title: "Queries that fit, and queries that do not",
  seed: 13,
  grid: { cols: 12, rows: 6 },
  layout: "aside-only",
  init: () => ({ ticks: [], iwh: "idle", fallback: false, call: false }),
  actors: {
    iwh: {
      role: "flow",
      at: [0, 0.2, 3.6, 2.9],
      view: (s) => (
        <Node icon={Zap} title="Interactive warehouse" sub="statement timeout 5 s" t={s.iwh === "timeout" ? "red" : "blue"}
              status={s.iwh === "timeout" ? { label: "limit reached", tone: "red" } : s.iwh === "running" ? { label: "running", tone: "yellow" } : { label: "ready", tone: "green" }} />
      ),
    },
    fallback: {
      role: "flow",
      at: [8.4, 0.2, 3.6, 2.9],
      view: (s) => <Node icon={Warehouse} title="Fallback warehouse" sub="standard warehouse" t={s.fallback ? "peach" : undefined}
                         status={s.fallback ? { label: "re-running", tone: "peach" } : { label: "idle", tone: "overlay" }} />,
    },
    timeline: {
      role: "aside",
      at: [0, 3.4, 12, 2.4],
      view: (s) => (
        <Timeline title="Query runtime on the interactive warehouse" span={8} unit="s" cursor={s.cursor} ticks={s.ticks}
                  bands={[{ from: 0, to: 5, label: "within limit", tone: "green" }, { from: 5, to: 8, label: "past 5 s", tone: "red" }]} />
      ),
    },
    call: {
      role: "aside",
      at: [4.0, 0.2, 4.0, 2.9],
      when: (s) => s.call,
      view: () => (
        <Callout icon={Ban} title="CALL is not supported" t="red">
          Stored procedures, and the <code>{"->>"}</code> pipe operator that uses them, cannot run here.
        </Callout>
      ),
    },
  },
  wires: [{ from: "iwh", to: "fallback", dashed: true, label: "retry", when: (s) => !s.call }],
  beats: [
    {
      id: "short",
      label: "Short queries",
      caption: "Selective queries finish in a fraction of a second, far inside the 5-second limit.",
      run: ({ step }) => {
        step(300, (s) => { s.focus = ["iwh", "timeline"]; s.iwh = "running"; });
        for (const [at, label] of [[0.2, "lookup"], [0.4, "top 20"], [0.7, "1-hour agg"]] as const) {
          step(500, (s) => { s.cursor = at; s.ticks = [...s.ticks, { at, label, tone: "green" }]; });
        }
        step(500, (s) => { s.iwh = "idle"; s.cursor = undefined; s.nods = ["iwh"]; });
      },
    },
    {
      id: "long",
      label: "A long scan",
      caption: "A query over a year of data is still running when it reaches 5 seconds.",
      run: ({ step }) => {
        step(300, (s) => { s.iwh = "running"; s.cursor = 0; s.focus = ["iwh", "timeline"]; });
        for (const c of [1.5, 3, 4.5, 5]) step(420, (s) => { s.cursor = c; });
        step(700, (s) => { s.iwh = "timeout"; s.ticks = [...s.ticks, { at: 5, label: "year scan", tone: "red" }]; s.shakes = ["iwh"]; });
      },
    },
    {
      id: "fallback",
      label: "Re-run elsewhere",
      caption: "The query is re-run on the fallback warehouse, and the client receives the result without an error.",
      run: ({ send, step }) => {
        step(300, (s) => { s.focus = ["iwh", "fallback", "timeline"]; });
        send("iwh", "fallback", "year scan", { ms: 900, tone: "peach", arrive: (s) => { s.fallback = true; s.iwh = "idle"; s.cursor = undefined; } });
        step(1100, (s) => { s.nods = ["fallback"]; });
        step(500, (s) => { s.fallback = false; });
      },
    },
    {
      id: "call",
      label: "Stored procedures",
      caption: "Some statements are not accepted at all, such as calls to stored procedures.",
      run: ({ step }) => {
        step(400, (s) => { s.focus = ["iwh", "call"]; s.call = true; });
        step(800, (s) => { s.shakes = ["iwh"]; });
      },
    },
  ],
});
