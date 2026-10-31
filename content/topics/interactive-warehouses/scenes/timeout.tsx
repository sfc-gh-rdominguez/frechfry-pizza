import { KeyRound, Terminal, Warehouse, Zap } from "lucide-react";
import { Callout, Node, Timeline } from "@/components/actors";
import { defineScene, type Base, type Tone } from "@/lib/engine/scene";

// The 5-second statement timeout, first without a fallback warehouse (the
// query is cancelled), then with one (the query is retried transparently).

type Tick = { at: number; label: string; tone?: Tone };
type S = Base & {
  iwh: "idle" | "running" | "timeout";
  fb: "none" | "idle" | "running";
  client: { label: string; tone: Tone } | undefined;
  ticks: Tick[]; cursor?: number; retryBand: boolean; rbac: boolean;
};

export default defineScene<S>({
  id: "iw-timeout",
  title: "The statement timeout and the fallback warehouse",
  seed: 32,
  grid: { cols: 12, rows: 6.2 },
  init: () => ({ iwh: "idle", fb: "none", client: undefined, ticks: [], retryBand: false, rbac: false }),
  actors: {
    client: {
      at: [0, 0.3, 2.6, 2.2],
      view: (s) => <Node icon={Terminal} title="Client" sub="90-day report" status={s.client} t={s.client?.tone === "red" ? "red" : undefined} />,
    },
    iwh: {
      at: [3.6, 0.3, 3.4, 2.2],
      view: (s) => (
        <Node icon={Zap} title="interactive_demo" sub="timeout 5 s, not adjustable upward" t={s.iwh === "timeout" ? "red" : "blue"}
              status={s.iwh === "timeout" ? { label: "timed out", tone: "red" } : s.iwh === "running" ? { label: "running", tone: "yellow" } : { label: "ready", tone: "green" }} />
      ),
    },
    fallback: {
      at: [8.2, 0.3, 3.8, 2.2],
      when: (s) => s.fb !== "none" && !s.rbac,
      view: (s) => <Node icon={Warehouse} title="fallback_wh" sub="standard, same size or larger" t={s.fb === "running" ? "peach" : undefined}
                         status={s.fb === "running" ? { label: "running retry", tone: "peach" } : { label: "auto-resume", tone: "overlay" }} />,
    },
    rbac: {
      at: [8.2, 0.3, 3.8, 2.2],
      when: (s) => s.rbac,
      view: () => (
        <Callout icon={KeyRound} title="USAGE on both warehouses" t="mauve">
          The querying role needs USAGE on the interactive warehouse and on its fallback.
        </Callout>
      ),
    },
    timeline: {
      at: [0, 3.2, 12, 1.6],
      view: (s) => (
        <Timeline title="Elapsed time for the client" span={12} unit="s" cursor={s.cursor} ticks={s.ticks}
                  bands={[{ from: 0, to: 5, label: "interactive", tone: s.iwh === "timeout" ? "red" : "blue" },
                    ...(s.retryBand ? [{ from: 5, to: 11, label: "fallback re-run", tone: "peach" as Tone }] : [])]} />
      ),
    },
  },
  wires: [
    { from: "client", to: "iwh" },
    { from: "iwh", to: "fallback", dashed: true, label: "retry", when: (s) => s.fb !== "none" && !s.rbac },
  ],
  beats: [
    {
      id: "no-fallback",
      label: "No fallback",
      caption: "Without a fallback warehouse, a query still running at 5 seconds is cancelled and the client gets an error.",
      run: ({ send, step }) => {
        step(300, (s) => { s.focus = ["client", "iwh", "timeline"]; });
        send("client", "iwh", "report", { ms: 600, arrive: (s) => { s.iwh = "running"; s.cursor = 0; } });
        for (const c of [1.5, 3, 4.5, 5]) step(380, (s) => { s.cursor = c; });
        step(500, (s) => { s.iwh = "timeout"; s.ticks = [{ at: 5, label: "cancelled", tone: "red" }]; s.shakes = ["iwh"]; });
        send("iwh", "client", "error", { ms: 600, tone: "red", arrive: (s) => { s.client = { label: "error", tone: "red" }; s.shakes = ["client"]; } });
      },
    },
    {
      id: "set",
      label: "Set a fallback",
      caption: "ALTER WAREHOUSE … SET FALLBACK_WAREHOUSE names a standard warehouse for retries.",
      run: ({ step }) => {
        step(400, (s) => { s.iwh = "idle"; s.client = undefined; s.ticks = []; s.cursor = undefined; s.focus = ["iwh", "fallback"]; });
        step(800, (s) => { s.fb = "idle"; s.nods = ["fallback"]; });
      },
    },
    {
      id: "retry",
      label: "Transparent retry",
      caption: "The same query times out at 5 seconds, is re-run on the fallback, and the client receives the result.",
      run: ({ send, step }) => {
        step(300, (s) => { s.focus = ["client", "iwh", "fallback", "timeline"]; });
        send("client", "iwh", "report", { ms: 600, arrive: (s) => { s.iwh = "running"; s.cursor = 0; } });
        for (const c of [2, 4, 5]) step(350, (s) => { s.cursor = c; });
        step(400, (s) => { s.iwh = "timeout"; s.ticks = [{ at: 5, label: "timeout", tone: "red" }]; });
        send("iwh", "fallback", "retry", { ms: 600, tone: "peach", arrive: (s) => { s.fb = "running"; s.iwh = "idle"; s.retryBand = true; } });
        for (const c of [7, 9, 11]) step(380, (s) => { s.cursor = c; });
        step(500, (s) => { s.fb = "idle"; s.ticks = [...s.ticks, { at: 11, label: "result", tone: "green" }]; s.client = { label: "result, no error", tone: "green" }; s.nods = ["client"]; });
      },
    },
    {
      id: "rbac",
      label: "Privileges",
      caption: "For the retry to run, the querying role needs USAGE on both warehouses.",
      run: ({ step }) => {
        step(400, (s) => { s.rbac = true; s.focus = ["client", "rbac"]; });
        step(800, (s) => { s.nods = ["rbac"]; });
      },
    },
  ],
});
