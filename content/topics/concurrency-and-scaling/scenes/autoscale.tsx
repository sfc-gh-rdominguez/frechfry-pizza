import { Database, Users } from "lucide-react";
import { Clusters, Node, Timeline } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// Auto-scale mode: MIN_CLUSTER_COUNT < MAX_CLUSTER_COUNT. Snowflake adds
// clusters as load rises (one at a time when MAX <= 10) and removes them,
// one at a time, after a sustained period of low load.

type S = Base & { demand: number; running: number; queued: number; t: number; ticks: { at: number; label: string; tone?: "green" | "red" | "yellow" | "blue" }[] };

const MIN = 1;
const MAX = 4;
const PER = 8;

const load = (s: S) => Math.min(1, s.demand / (s.running * PER));

export default defineScene<S>({
  id: "cs-autoscale",
  title: "Adding clusters under load",
  seed: 82,
  grid: { cols: 12, rows: 6.2 },
  init: () => ({ demand: 5, running: MIN, queued: 0, t: 0, ticks: [] }),
  actors: {
    table: { role: "source", at: [0, 0.6, 2.4, 2.2], view: () => <Node icon={Database} title="ACTIVITY" sub="interactive table" /> },
    users: {
      role: "consumer",
      at: [9.4, 0.6, 2.6, 2.2],
      view: (s) => <Node icon={Users} title="Dashboard users" sub={`${s.demand} concurrent queries`} meter={{ value: s.demand / 40, label: "demand" }} />,
    },
    wh: {
      role: "flow",
      at: [3.0, 0.2, 5.8, 3.1],
      view: (s) => <Clusters title="Interactive WH" sub={`MIN_CLUSTER_COUNT = ${MIN} · MAX_CLUSTER_COUNT = ${MAX}`} min={MIN} max={MAX}
                             running={s.running} load={load(s)} queued={s.queued} />,
    },
    tl: {
      role: "aside",
      at: [0, 3.9, 12, 2.1],
      view: (s) => <Timeline title="Cluster events" span={60} unit="min" ticks={s.ticks} cursor={s.t} />,
    },
  },
  wires: [{ from: "table", to: "wh" }, { from: "wh", to: "users" }],
  beats: [
    {
      id: "base",
      label: "Base load",
      caption: "At base load the warehouse runs its minimum of one cluster.",
      run: ({ send }) => {
        send("users", "wh", "5 q", { request: true, arrive: (s) => { s.focus = ["users", "wh"]; s.t = 5; s.ticks = [{ at: 0, label: "C1", tone: "green" }]; } });
      },
    },
    {
      id: "surge",
      label: "A surge",
      caption: "When load approaches capacity, Snowflake starts one additional cluster and spreads queries across both.",
      run: ({ send, step }) => {
        send("users", "wh", "+9 q", { request: true, tone: "yellow", arrive: (s) => { s.demand = 14; s.t = 15; s.focus = ["users", "wh"]; } });
        step(900, (s) => { s.running = 2; s.nods = ["wh"]; s.ticks.push({ at: 16, label: "+C2", tone: "green" }); });
      },
    },
    {
      id: "more",
      label: "Scaling out",
      caption: "Demand keeps rising, so clusters are added one at a time up to MAX_CLUSTER_COUNT.",
      run: ({ send, step }) => {
        send("users", "wh", "+12 q", { request: true, tone: "yellow", arrive: (s) => { s.demand = 26; s.t = 22; } });
        step(800, (s) => { s.running = 3; s.nods = ["wh"]; s.ticks.push({ at: 23, label: "+C3", tone: "green" }); });
        send("users", "wh", "+6 q", { request: true, tone: "yellow", arrive: (s) => { s.demand = 32; s.t = 28; } });
        step(800, (s) => { s.running = 4; s.nods = ["wh"]; s.ticks.push({ at: 29, label: "+C4", tone: "green" }); });
      },
    },
    {
      id: "ceiling",
      label: "The ceiling",
      caption: "At MAX_CLUSTER_COUNT no further clusters can start, so additional queries queue.",
      run: ({ send, step }) => {
        send("users", "wh", "+6 q", { request: true, tone: "red", arrive: (s) => { s.demand = 38; s.queued = 6; s.t = 33; s.shakes = ["wh"]; } });
        step(800, (s) => { s.ticks.push({ at: 33, label: "queue", tone: "red" }); s.focus = ["wh", "tl"]; });
      },
    },
    {
      id: "quiet",
      label: "Load falls",
      caption: "After a sustained period of low load, idle clusters shut down one at a time until the minimum remains.",
      run: ({ step }) => {
        step(700, (s) => { s.demand = 6; s.queued = 0; s.t = 40; s.focus = []; });
        for (const [r, at] of [[3, 46], [2, 52], [1, 58]] as const) {
          step(700, (s) => { s.running = r; s.t = at; s.ticks.push({ at, label: `−C${r + 1}`, tone: "yellow" }); });
        }
      },
    },
  ],
});
