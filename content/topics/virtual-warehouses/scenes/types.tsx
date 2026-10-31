import { BrainCircuit, Database, LayoutDashboard, Table2, Zap } from "lucide-react";
import { Node } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// The two warehouse types from the overview, stacked as alternatives:
// a standard warehouse for queries and a Snowpark-optimized one for
// memory-heavy Snowpark code.

type S = Base & { std: boolean; spo: boolean; mem: string; fit: boolean };

export default defineScene<S>({
  id: "vw-types",
  title: "Standard and Snowpark-optimized warehouses",
  seed: 303,
  grid: { cols: 12, rows: 6.4 },
  init: () => ({ std: false, spo: false, mem: "", fit: false }),
  actors: {
    orders: { role: "source", at: [0, 0.2, 2.8, 2.4], view: () => <Node icon={Database} title="ORDERS" sub="table" /> },
    feats: { role: "source", at: [0, 3.8, 2.8, 2.4], view: () => <Node icon={Table2} title="FEATURES" sub="training data" /> },
    std: {
      role: "flow",
      at: [3.6, 0.2, 4.4, 2.4],
      view: (s) => <Node icon={Zap} title="QUERY_WH" sub="WAREHOUSE_TYPE = STANDARD" t={s.std ? "blue" : undefined}
                         badges={[{ label: "default type" }]} />,
    },
    spo: {
      role: "flow",
      at: [3.6, 3.6, 4.4, 2.8],
      view: (s) => <Node icon={Zap} title="ML_WH" sub="'SNOWPARK-OPTIMIZED'" t={s.spo ? "mauve" : undefined}
                         badges={[{ label: s.mem || "16x memory per node", tone: s.mem ? "mauve" : undefined }]}
                         status={s.fit ? { label: "slower to resume", tone: "peach" } : undefined} />,
    },
    dash: {
      role: "consumer",
      at: [8.8, 0.2, 3.2, 2.4],
      view: (s) => <Node icon={LayoutDashboard} title="Dashboards" sub="SQL queries" status={s.std ? { label: "answered", tone: "green" } : undefined} />,
    },
    train: {
      role: "consumer",
      at: [8.8, 3.8, 3.2, 2.4],
      view: (s) => <Node icon={BrainCircuit} title="Training" sub="Snowpark procedure" status={s.spo ? { label: "running", tone: "mauve" } : undefined} />,
    },
  },
  wires: [
    { from: "orders", to: "std" },
    { from: "feats", to: "spo" },
    { from: "std", to: "dash" },
    { from: "spo", to: "train" },
  ],
  beats: [
    {
      id: "standard",
      label: "Standard",
      caption: "A standard warehouse, the default type, runs the dashboards' SQL queries.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["orders", "std", "dash"]; });
        send("dash", "std", "SELECT", { request: true, ms: 550 });
        send("orders", "std", "data", { ms: 550 });
        send("std", "dash", "rows", { ms: 550, tone: "green", arrive: (s) => { s.std = true; s.nods = ["dash"]; } });
      },
    },
    {
      id: "snowpark",
      label: "Snowpark-optimized",
      caption: "A Snowpark-optimized warehouse runs a memory-heavy training procedure, with 16 times the memory per node by default.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["feats", "spo", "train"]; });
        send("train", "spo", "CALL train()", { request: true, ms: 600, tone: "mauve" });
        send("feats", "spo", "data", { ms: 600, tone: "mauve", arrive: (s) => { s.spo = true; s.nods = ["spo"]; } });
      },
    },
    {
      id: "memory",
      label: "Memory and CPU",
      caption: "RESOURCE_CONSTRAINT can give a Snowpark-optimized warehouse more memory per node or an x86 CPU architecture.",
      run: ({ step }) => { step(900, (s) => { s.mem = "MEMORY_16X_X86"; s.focus = ["spo"]; s.nods = ["spo"]; }); },
    },
    {
      id: "fit",
      label: "Which to use",
      caption: "Workloads that do not use Snowpark might not benefit from the Snowpark-optimized type, which can also take longer to create and resume.",
      run: ({ step }) => { step(900, (s) => { s.fit = true; s.focus = ["std", "spo"]; }); },
    },
  ],
});
