import { Database, Gauge, Users } from "lucide-react";
import { Callout, Clusters, Node } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// One cluster, rising demand. Each cluster runs a limited number of statements
// at once; past that limit, new statements wait in the queue.

type S = Base & { active: number; queued: number; limit: boolean };

const CAP = 8; // illustrative statements one cluster runs at once

export default defineScene<S>({
  id: "cs-queue",
  title: "Concurrent queries on a single cluster",
  seed: 81,
  grid: { cols: 12, rows: 6.4 },
  init: () => ({ active: 0, queued: 0, limit: false }),
  actors: {
    table: { role: "source", at: [0, 0.6, 2.2, 2.2], view: () => <Node icon={Database} title="ACTIVITY" sub="interactive table" /> },
    users: {
      role: "consumer",
      at: [9.2, 0.2, 2.8, 3.0],
      view: (s) => <Node icon={Users} title="Dashboard users" sub={`${s.active + s.queued} queries in flight`}
                         meter={{ value: Math.min(1, (s.active + s.queued) / 16), label: "demand" }} />,
    },
    wh: {
      role: "flow",
      at: [2.8, 0.2, 5.6, 3.0],
      view: (s) => <Clusters title="Interactive WH" sub="MAX_CLUSTER_COUNT = 1" max={1} running={1} load={s.active / CAP} queued={s.queued} />,
    },
    slots: {
      role: "aside",
      at: [0, 3.9, 5.6, 2.2],
      view: (s) => <Node icon={Gauge} title="Running" sub={`${s.active} of ${CAP} slots`} t={s.active >= CAP ? "red" : undefined}
                         meter={{ value: s.active / CAP, tone: s.active >= CAP ? "red" : "green" }} />,
    },
    note: {
      role: "aside",
      at: [6.2, 3.9, 5.8, 2.2],
      when: (s) => s.limit,
      view: () => <Callout icon={Gauge} title="Concurrency limit">Further statements wait until a running one finishes.</Callout>,
    },
  },
  wires: [{ from: "table", to: "wh" }, { from: "wh", to: "users" }, { from: "wh", to: "slots" }],
  beats: [
    {
      id: "light",
      label: "Light load",
      caption: "Two queries run at once and the cluster has spare capacity.",
      run: ({ send }) => {
        send("users", "wh", "q1", { request: true, arrive: (s) => { s.active = 1; s.focus = ["users", "wh"]; } });
        send("users", "wh", "q2", { request: true, arrive: (s) => { s.active = 2; s.nods = ["wh"]; } });
      },
    },
    {
      id: "rising",
      label: "Demand rises",
      caption: "As more users open the dashboard, the cluster approaches its concurrency limit.",
      run: ({ sendAll, step }) => {
        for (let n = 3; n <= 7; n += 2) {
          sendAll([{ from: "users", to: "wh", label: `q${n}`, request: true }, { from: "users", to: "wh", label: `q${n + 1}`, request: true }],
            { ms: 600, arrive: (s) => { s.active = Math.min(n + 1, 7); s.focus = ["users", "wh", "slots"]; } });
        }
        step(600, () => {});
      },
    },
    {
      id: "queue",
      label: "Queries queue",
      caption: "All slots are busy, so new queries wait in the queue before they start.",
      run: ({ sendAll, step }) => {
        step(400, (s) => { s.active = CAP; });
        for (let q = 2; q <= 6; q += 2) {
          sendAll([{ from: "users", to: "wh", label: "q", tone: "red", request: true }, { from: "users", to: "wh", label: "q", tone: "red", request: true }],
            { ms: 600, arrive: (s) => { s.queued = q; s.shakes = ["wh"]; s.focus = ["wh", "slots"]; } });
        }
      },
    },
    {
      id: "limit",
      label: "Waiting time",
      caption: "Time spent in the queue adds to the latency of every waiting query.",
      run: ({ step }) => {
        step(900, (s) => { s.limit = true; s.focus = ["wh", "note"]; });
        step(900, (s) => { s.queued = 7; s.shakes = ["users"]; });
      },
    },
  ],
});
