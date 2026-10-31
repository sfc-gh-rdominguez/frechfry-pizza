import { Copy, Database, Layers, Warehouse, Zap } from "lucide-react";
import { Node } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// Zero-copy: the interactive warehouse reads the existing standard table.
// Copying it into an interactive table is an option, not a prerequisite.

type S = Base & { copy: "none" | "offered" | "dropped"; iwh: boolean; copies: number; served: number };

export default defineScene<S>({
  id: "zc-direct",
  title: "Querying an existing table without copying it",
  seed: 61,
  grid: { cols: 12, rows: 6 },
  init: () => ({ copy: "none", iwh: false, copies: 1, served: 0 }),
  actors: {
    load: { at: [0, 0.2, 2.6, 2.0], view: () => <Node icon={Layers} title="Pipelines" sub="existing loads" /> },
    orders: {
      at: [3.6, 1.8, 3.2, 2.4],
      view: (s) => <Node icon={Database} title="ORDERS" sub="standard table" badges={[{ label: `${s.copies} ${s.copies === 1 ? "copy" : "copies"} of the data`, tone: s.copies === 1 ? "green" : "yellow" }]} />,
    },
    wh: { at: [0, 3.8, 2.6, 2.0], view: () => <Node icon={Warehouse} title="Standard WH" sub="existing reports" /> },
    copy: {
      at: [8.2, 0, 3.8, 2.2],
      when: (s) => s.copy === "offered",
      view: () => <Node icon={Copy} title="ORDERS_IT" sub="optional CTAS copy" t="yellow" badges={[{ label: "Interactive" }, { label: "not required", tone: "yellow" }]} />,
    },
    iwh: {
      at: [8.2, 3.4, 3.8, 2.4],
      when: (s) => s.iwh,
      view: (s) => <Node icon={Zap} title="Interactive WH" sub="low-latency serving" t="blue"
                         status={s.served ? { label: `${s.served} queries served`, tone: "green" } : { label: "ready", tone: "overlay" }} />,
    },
  },
  wires: [
    { from: "load", to: "orders" },
    { from: "wh", to: "orders" },
    { from: "orders", to: "copy", dashed: true, when: (s) => s.copy === "offered" },
    { from: "iwh", to: "orders", when: (s) => s.iwh },
  ],
  beats: [
    {
      id: "existing",
      label: "Existing table",
      caption: "A standard table is loaded by existing pipelines and queried by a standard warehouse.",
      run: ({ send }) => {
        send("load", "orders", "load", { ms: 800 });
        send("wh", "orders", "report", { ms: 800, arrive: (s) => { s.nods = ["orders"]; } });
      },
    },
    {
      id: "copy",
      label: "A copy is optional",
      caption: "Copying the table into an interactive table would create a second copy of the data.",
      run: ({ step, send }) => {
        step(400, (s) => { s.copy = "offered"; s.focus = ["orders", "copy"]; });
        send("orders", "copy", "AS SELECT", { ms: 900, tone: "yellow", ghost: true, arrive: (s) => { s.copies = 2; } });
      },
    },
    {
      id: "direct",
      label: "Direct queries",
      caption: "The interactive warehouse queries the standard table directly, so only one copy of the data exists.",
      run: ({ step, send }) => {
        step(500, (s) => { s.copy = "dropped"; s.copies = 1; s.iwh = true; s.focus = ["orders", "iwh"]; });
        for (let i = 0; i < 3; i++) send("iwh", "orders", "SELECT", { ms: 600, tone: "blue", arrive: (s) => { s.served++; } });
        step(400, (s) => { s.nods = ["iwh"]; });
      },
    },
    {
      id: "shared",
      label: "One table, two warehouses",
      caption: "Pipelines, reports and low-latency queries all use the same table.",
      run: ({ sendAll, step }) => {
        step(300, (s) => { s.focus = []; });
        sendAll([
          { from: "load", to: "orders", label: "load" },
          { from: "wh", to: "orders", label: "report" },
          { from: "iwh", to: "orders", label: "SELECT", tone: "blue" },
        ], { ms: 900, arrive: (s) => { s.served++; s.nods = ["orders"]; } });
      },
    },
  ],
});
