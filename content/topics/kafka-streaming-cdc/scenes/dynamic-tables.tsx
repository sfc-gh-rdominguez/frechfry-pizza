import { Clock, Layers, Radio, Sigma, TriangleAlert } from "lucide-react";
import { Callout, LatencyBudget, Node } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";
import { budget, spend, total, type Budget } from "@/lib/sims/latency";

// The first design: land, dedup with a dynamic table, aggregate with another.
// Each dynamic table refreshes on a target lag of at least a minute, so an
// event can wait a full lag at every hop. Two hops blow the budget.

type Hop = "kafka" | "landing" | "dedup" | "agg";
type S = Base & { budget: Budget; at: Hop; waiting?: "dedup" | "agg"; blown: boolean };

const refresh = (s: S, hop: "dedup" | "agg") =>
  s.waiting === hop ? { label: "waiting for refresh", tone: "yellow" as const } : s.at === hop ? { label: "refreshed", tone: "green" as const } : undefined;

export default defineScene<S>({
  id: "dynamic-tables",
  title: "Two dynamic table refreshes against a 60-second target",
  seed: 2,
  grid: { cols: 12, rows: 6 },
  init: () => ({ budget: budget(60, 140), at: "kafka", blown: false }),
  actors: {
    kafka: { role: "source", at: [0, 0.4, 2.2, 2.4], view: () => <Node icon={Radio} title="Kafka" sub="via connector" /> },
    landing: {
      role: "flow",
      at: [3.2, 0.4, 2.2, 2.4],
      view: (s) => <Node icon={Layers} title="Landing table" sub="every delivery" t={s.at === "landing" ? "blue" : undefined} />,
    },
    dedup: {
      role: "flow",
      at: [6.4, 0.4, 2.2, 2.4],
      view: (s) => <Node icon={Clock} title="Dedup DT" sub="TARGET_LAG ≥ 1 min" t={s.waiting === "dedup" ? "yellow" : s.at === "dedup" ? "blue" : undefined} status={refresh(s, "dedup")} />,
    },
    agg: {
      role: "consumer",
      at: [9.6, 0.4, 2.4, 2.4],
      view: (s) => <Node icon={Sigma} title="Aggregate DT" sub="TARGET_LAG ≥ 1 min" t={s.waiting === "agg" ? "yellow" : s.at === "agg" ? "blue" : undefined} status={refresh(s, "agg")} />,
    },
    verdict: {
      role: "aside",
      at: [6.4, 3.0, 5.6, 1.2],
      when: (s) => s.blown,
      view: (s) => <Callout icon={TriangleAlert} title={`${total(s.budget)}s elapsed, over the 60s target`} t="red">This is before any query runs.</Callout>,
    },
    budget: { role: "aside", at: [0, 4.4, 12, 1.5], view: (s) => <LatencyBudget b={s.budget} /> },
  },
  wires: [
    { from: "kafka", to: "landing" },
    { from: "landing", to: "dedup" },
    { from: "dedup", to: "agg" },
  ],
  beats: [
    {
      id: "land",
      label: "Lands",
      caption: "The event is written to the landing table within seconds.",
      run: ({ send }) => {
        send("kafka", "landing", "evt", { arrive: (s) => { s.at = "landing"; spend(s.budget, "to landing", 9); s.focus = ["kafka", "landing"]; s.nods = ["landing"]; } });
      },
    },
    {
      id: "wait-dedup",
      label: "Waits for the dedup refresh",
      caption: "The dedup dynamic table picks up the event at its next refresh. With a target lag of at least one minute, the total exceeds 60 seconds.",
      run: ({ step, send }) => {
        step(900, (s) => { s.waiting = "dedup"; s.focus = ["landing", "dedup"]; });
        step(1100, (s) => { spend(s.budget, "dedup DT lag", 60); s.blown = true; s.shakes = ["budget"]; });
        send("landing", "dedup", "evt", { arrive: (s) => { s.waiting = undefined; s.at = "dedup"; } });
      },
    },
    {
      id: "wait-agg",
      label: "Waits again",
      caption: "The aggregate dynamic table waits for its own refresh, which can add another minute.",
      run: ({ step, send }) => {
        step(900, (s) => { s.waiting = "agg"; s.focus = ["dedup", "agg", "verdict"]; });
        step(1100, (s) => { spend(s.budget, "aggregate DT lag", 60); s.shakes = ["budget", "verdict"]; });
        send("dedup", "agg", "evt", { arrive: (s) => { s.waiting = undefined; s.at = "agg"; } });
      },
    },
    {
      id: "verdict",
      label: "Accumulated lag",
      caption: "Each dynamic table in the path can add up to one target lag of delay.",
      run: ({ step }) => { step(800, (s) => { s.focus = []; }); },
    },
  ],
});
