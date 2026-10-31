import { Copy, User } from "lucide-react";
import { Callout, Node, Partitions, type CellState } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// A zero-copy clone starts by referencing every micro-partition of its source.
// DML on either table writes new micro-partitions owned by that table only;
// the other table is unaffected. Partition counts are illustrative.

type S = Base & { cloned: boolean; devChanged: boolean; srcChanged: boolean };

const N = 12;
const cell = (id: string, label: string, state: CellState) => ({ id, label, state });

const source = (s: S) => Array.from({ length: N }, (_, i) =>
  s.srcChanged && i >= 10 ? cell(`s${i}`, `s${i - 9}`, "new") : cell(`p${i}`, `p${i + 1}`, "idle"));
const clone = (s: S) => Array.from({ length: N }, (_, i) =>
  s.devChanged && (i === 2 || i === 3) ? cell(`d${i}`, `d${i - 1}`, "new") : cell(`p${i}`, `p${i + 1}`, "scanned"));

const owned = (s: S) => (s.devChanged ? 2 : 0);

export default defineScene<S>({
  id: "cln-share",
  title: "Shared micro-partitions",
  seed: 401,
  grid: { cols: 12, rows: 6.4 },
  init: () => ({ cloned: false, devChanged: false, srcChanged: false }),
  actors: {
    orders: {
      role: "source",
      at: [0, 0, 4.4, 4.0],
      view: (s) => <Partitions title="ORDERS" sub="source table" cols={6} cells={source(s)} badges={[{ label: `owns ${N} micro-partitions` }]} />,
    },
    devEmpty: {
      role: "flow",
      at: [5.0, 0.8, 4.4, 2.4],
      when: (s) => !s.cloned,
      view: () => <Node icon={Copy} title="ORDERS_DEV" sub="not created yet" />,
    },
    dev: {
      role: "flow",
      at: [5.0, 0, 4.4, 4.0],
      when: (s) => s.cloned,
      view: (s) => (
        <Partitions title="ORDERS_DEV" sub="clone of ORDERS" cols={6} cells={clone(s)}
                    badges={[{ label: `owns ${owned(s)}`, tone: owned(s) ? "green" : undefined }, { label: `references ${N - owned(s)}`, tone: "blue" }]} />
      ),
    },
    devuser: { role: "consumer", at: [9.8, 0.8, 2.2, 2.4], view: () => <Node icon={User} title="Developer" sub="tests on the clone" /> },
    note: {
      role: "aside",
      at: [0, 4.6, 12, 1.6],
      view: (s) => (
        <Callout title="Highlighted cells in ORDERS_DEV are shared with ORDERS" t="overlay">
          {s.srcChanged ? "Changes to ORDERS write micro-partitions that ORDERS_DEV never sees." : s.devChanged ? "Changes to ORDERS_DEV write new micro-partitions owned by the clone; ORDERS is unchanged." : s.cloned ? "The clone uses no additional data storage when it is created." : "ORDERS holds 12 micro-partitions; there is no clone yet."}
        </Callout>
      ),
    },
  },
  wires: [
    { from: "orders", to: "devEmpty", when: (s) => !s.cloned, dashed: true },
    { from: "orders", to: "dev", when: (s) => s.cloned },
    { from: "dev", to: "devuser", when: (s) => s.cloned },
  ],
  beats: [
    {
      id: "clone",
      label: "Clone",
      caption: "CREATE TABLE orders_dev CLONE orders creates a table that references all twelve of ORDERS' micro-partitions.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["devuser", "orders"]; });
        send("devuser", "orders", "CREATE … CLONE", { request: true, ms: 800 });
        step(900, (s) => { s.cloned = true; s.focus = ["orders", "dev", "note"]; s.nods = ["dev"]; });
      },
    },
    {
      id: "change-clone",
      label: "Change the clone",
      caption: "An UPDATE on the clone writes two new micro-partitions owned by ORDERS_DEV, and ORDERS is unchanged.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["devuser", "dev"]; });
        send("devuser", "dev", "UPDATE", { request: true, ms: 700, tone: "green" });
        step(900, (s) => { s.devChanged = true; s.nods = ["dev"]; s.focus = ["orders", "dev", "note"]; });
      },
    },
    {
      id: "change-source",
      label: "Change the source",
      caption: "An UPDATE on ORDERS writes new micro-partitions owned by ORDERS, and the clone still sees the earlier data.",
      run: ({ step }) => {
        step(300, (s) => { s.focus = ["orders"]; });
        step(900, (s) => { s.srcChanged = true; s.nods = ["orders"]; s.focus = ["orders", "dev", "note"]; });
        step(500, (s) => { s.focus = []; });
      },
    },
  ],
});
