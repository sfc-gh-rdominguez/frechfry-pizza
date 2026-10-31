import { Database, Users } from "lucide-react";
import { Clusters, Node } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// Scaling out: an auto-scale multi-cluster warehouse (MIN 1, MAX 3) starts
// clusters when queries queue and shuts them down when load falls.
// User counts and loads are illustrative.

type S = Base & { running: number; load: number; queued: number; users: number };

export default defineScene<S>({
  id: "ss-out",
  title: "Scaling out: more clusters for concurrency",
  seed: 322,
  grid: { cols: 12, rows: 6.4 },
  init: () => ({ running: 1, load: 0.3, queued: 0, users: 4 }),
  actors: {
    table: { role: "source", at: [0, 1.8, 2.8, 2.4], view: () => <Node icon={Database} title="ORDERS" sub="table in storage" /> },
    wh: {
      role: "flow",
      at: [3.6, 0.8, 4.8, 4.4],
      view: (s) => <Clusters title="REPORT_WH" sub="Medium · MIN 1 · MAX 3" min={1} max={3} running={s.running} load={s.load} queued={s.queued} />,
    },
    users: {
      role: "consumer",
      at: [9.0, 1.8, 3.0, 2.4],
      view: (s) => <Node icon={Users} title="Dashboards" sub={`${s.users} users at once`} status={s.queued ? { label: "waiting", tone: "yellow" } : { label: "answered", tone: "green" }} />,
    },
  },
  wires: [
    { from: "table", to: "wh" },
    { from: "wh", to: "users" },
  ],
  beats: [
    {
      id: "one",
      label: "One cluster",
      caption: "With a few users, one Medium cluster runs every query as it arrives.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["table", "wh", "users"]; });
        send("users", "wh", "SELECTs", { request: true, ms: 550 });
        send("table", "wh", "data", { ms: 550 });
        send("wh", "users", "rows", { ms: 500, tone: "green", arrive: (s) => { s.nods = ["users"]; } });
      },
    },
    {
      id: "queue",
      label: "Queuing",
      caption: "As many more users query at once, the cluster runs out of resources and queries start to queue.",
      run: ({ step, send }) => {
        send("users", "wh", "SELECTs", { request: true, ms: 550, arrive: (s) => { s.users = 40; s.load = 0.98; s.queued = 9; s.shakes = ["wh"]; } });
        step(600, (s) => { s.focus = ["wh", "users"]; });
      },
    },
    {
      id: "scale",
      label: "Scale out",
      caption: "In auto-scale mode, Snowflake starts more clusters of the same size, up to the maximum, and the queue clears.",
      run: ({ step, send }) => {
        step(700, (s) => { s.running = 2; s.load = 0.85; s.queued = 4; s.nods = ["wh"]; });
        step(700, (s) => { s.running = 3; s.load = 0.65; s.queued = 0; s.nods = ["wh"]; });
        send("wh", "users", "rows", { ms: 500, tone: "green", arrive: (s) => { s.nods = ["users"]; } });
      },
    },
    {
      id: "down",
      label: "Scale in",
      caption: "As the load decreases, Snowflake shuts clusters down, and credits are billed only for the clusters that run.",
      run: ({ step }) => {
        step(700, (s) => { s.users = 12; s.running = 2; s.load = 0.4; s.focus = ["wh"]; });
        step(700, (s) => { s.users = 4; s.running = 1; s.load = 0.3; });
      },
    },
  ],
});
