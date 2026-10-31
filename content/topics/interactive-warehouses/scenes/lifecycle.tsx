import { Database, Receipt, Zap } from "lucide-react";
import { Callout, Node, Partitions, Timeline } from "@/components/actors";
import type { CellState } from "@/components/actors";
import { defineScene, type Base, type Tone } from "@/lib/engine/scene";

// Detaching a table stops caching it. Suspending resets the cache; resuming
// starts warming again, and early queries read from remote storage.

type Tick = { at: number; label: string; tone?: Tone };
type S = Base & {
  state: "running" | "suspended" | "warming";
  orders: CellState[]; customers: CellState[];
  attached: boolean; ticks: Tick[]; billing: boolean;
};

const N = 16;
const all = (st: CellState): CellState[] => Array.from({ length: N }, () => st);

export default defineScene<S>({
  id: "iw-lifecycle",
  title: "Detaching, suspending and resuming",
  seed: 33,
  grid: { cols: 12, rows: 7.4 },
  init: () => ({ state: "running", orders: all("warm"), customers: all("warm"), attached: true, ticks: [], billing: false }),
  actors: {
    iwh: {
      role: "flow",
      at: [6.2, 1.4, 3.6, 2.4],
      when: (s) => !s.billing,
      view: (s) => {
        const warm = s.orders.filter((c) => c === "warm").length / N;
        return (
          <Node icon={Zap} title="interactive_demo" sub="AUTO_SUSPEND ≥ 24 hours" t={s.state === "suspended" ? undefined : "blue"}
                status={s.state === "suspended" ? { label: "suspended", tone: "overlay" } : s.state === "warming" ? { label: "resumed, warming", tone: "yellow" } : { label: "running", tone: "green" }}
                meter={{ value: s.state === "suspended" ? 0 : warm, label: "cache", tone: "teal" }} />
        );
      },
    },
    orders: {
      role: "source",
      at: [0, 0, 4.0, 2.6],
      view: (s) => <Partitions title="ORDERS" sub="attached" cols={4} cells={s.orders.map((state, i) => ({ id: `o${i}`, state }))} />,
    },
    customers: {
      role: "source",
      at: [0, 2.8, 4.0, 2.6],
      when: (s) => s.attached,
      view: (s) => <Partitions title="CUSTOMERS" sub="attached" cols={4} cells={s.customers.map((state, i) => ({ id: `c${i}`, state }))} />,
    },
    detached: {
      role: "source",
      at: [0, 2.8, 4.0, 2.6],
      when: (s) => !s.attached,
      view: () => <Node icon={Database} title="CUSTOMERS" sub="table still exists" badges={[{ label: "detached", tone: "overlay" }]} />,
    },
    timeline: {
      role: "aside",
      at: [0, 5.8, 12, 1.5],
      view: (s) => <Timeline title="Query latency after resume (illustrative)" span={10} unit="queries" ticks={s.ticks} />,
    },
    billing: {
      role: "aside",
      at: [6.2, 1.4, 3.6, 2.4],
      when: (s) => s.billing,
      view: () => (
        <Callout icon={Receipt} title="Each resume: 1-hour minimum" t="peach">
          Avoid repeated suspend and resume cycles.
        </Callout>
      ),
    },
  },
  wires: [
    { from: "orders", to: "iwh", when: (s) => !s.billing },
  ],
  beats: [
    {
      id: "detach",
      label: "DROP TABLES",
      caption: "ALTER WAREHOUSE … DROP TABLES detaches CUSTOMERS; the table remains, but is no longer kept in the cache.",
      run: ({ step }) => {
        step(400, (s) => { s.focus = ["iwh", "customers"]; });
        step(600, (s) => { s.customers = all("cold"); s.shakes = ["customers"]; });
        step(700, (s) => { s.attached = false; s.focus = ["iwh", "detached"]; });
      },
    },
    {
      id: "suspend",
      label: "Suspend",
      caption: "Suspending the warehouse resets its cache.",
      run: ({ step }) => {
        step(400, (s) => { s.focus = ["iwh", "orders"]; });
        step(700, (s) => { s.state = "suspended"; });
        for (let k = 0; k < 4; k++) step(250, (s) => { s.orders = s.orders.map((c, i) => (i < (k + 1) * 4 ? "cold" : c)); });
      },
    },
    {
      id: "resume",
      label: "Resume and re-warm",
      caption: "After resume, attached tables are warmed again, and early queries are slow until it finishes.",
      run: ({ step }) => {
        step(400, (s) => { s.state = "warming"; s.focus = ["iwh", "orders", "timeline"]; s.nods = ["iwh"]; });
        const lat: [string, Tone][] = [["slow", "red"], ["slow", "red"], ["faster", "yellow"], ["fast", "green"], ["fast", "green"], ["fast", "green"]];
        lat.forEach(([label, tone], q) => {
          step(450, (s) => {
            s.orders = s.orders.map((c, i) => (i < Math.min(N, (q + 1) * 3) ? "warm" : c));
            s.ticks = [...s.ticks, { at: q * 1.6 + 0.6, label, tone }];
          });
        });
        step(500, (s) => { s.orders = all("warm"); s.state = "running"; s.nods = ["orders"]; });
      },
    },
    {
      id: "billing",
      label: "Billing",
      caption: "Each resume starts a new one-hour minimum billing period.",
      run: ({ step }) => {
        step(400, (s) => { s.billing = true; s.focus = ["billing"]; });
        step(800, (s) => { s.nods = ["billing"]; });
      },
    },
  ],
});
