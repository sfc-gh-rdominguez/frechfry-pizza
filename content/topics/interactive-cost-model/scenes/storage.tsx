import { Database, HardDrive, RefreshCw, Server } from "lucide-react";
import { Node } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// Where the charges come from: interactive warehouse compute, storage for
// interactive tables at the standard per-TB rate, and, for auto-refresh
// tables, the standard warehouse named in the WAREHOUSE clause.

type S = Base & { lit: string[] };

const on = (s: S, id: string) => s.lit.includes(id);

export default defineScene<S>({
  id: "cm-storage",
  title: "Compute, storage, and refresh charges",
  seed: 104,
  grid: { cols: 12, rows: 6.8 },
  init: () => ({ lit: [] }),
  actors: {
    source: { role: "source", at: [0, 0.6, 2.4, 2.2], view: () => <Node icon={Database} title="Source table" sub="standard table" /> },
    refresh: {
      role: "flow",
      at: [2.8, 3.8, 3.2, 2.8],
      view: (s) => <Node icon={RefreshCw} title="Refresh WH" sub="standard warehouse" t={on(s, "refresh") ? "mauve" : undefined}
                         status={on(s, "refresh") ? { label: "refresh compute", tone: "mauve" } : undefined} />,
    },
    table: {
      role: "flow",
      at: [5.8, 0.6, 3.0, 3.4],
      view: (s) => <Node icon={HardDrive} title="Interactive table" sub="TARGET_LAG = '20 minutes'" t={on(s, "storage") ? "teal" : undefined}
                         badges={on(s, "storage") ? [{ label: "same per-TB price", tone: "teal" }] : undefined} />,
    },
    wh: {
      role: "consumer",
      at: [9.2, 0.6, 2.8, 3.4],
      view: (s) => <Node icon={Server} title="Interactive WH" sub="serves queries" t={on(s, "compute") ? "peach" : undefined}
                         status={on(s, "compute") ? { label: "billed when on", tone: "peach" } : undefined} />,
    },
  },
  wires: [
    { from: "source", to: "table", label: "refresh" },
    { from: "refresh", to: "table", dashed: true },
    { from: "table", to: "wh" },
  ],
  beats: [
    {
      id: "compute",
      label: "Warehouse compute",
      caption: "The interactive warehouse incurs compute charges whenever it is active.",
      run: ({ step }) => { step(900, (s) => { s.lit = ["compute"]; s.focus = ["wh"]; s.nods = ["wh"]; }); },
    },
    {
      id: "storage",
      label: "Table storage",
      caption: "Interactive tables incur storage charges at the same per-TB price as standard tables.",
      run: ({ step, send }) => {
        step(400, (s) => { s.focus = ["table"]; });
        send("table", "wh", "data", { arrive: (s) => { s.lit.push("storage"); s.nods = ["table"]; } });
      },
    },
    {
      id: "refresh",
      label: "Refresh warehouse",
      caption: "An auto-refresh interactive table runs its refreshes on the standard warehouse named in its definition.",
      run: ({ send, step }) => {
        step(400, (s) => { s.focus = ["source", "refresh", "table"]; });
        send("source", "table", "changes", { arrive: (s) => { s.lit.push("refresh"); s.nods = ["refresh"]; } });
      },
    },
    {
      id: "all",
      label: "Three sources",
      caption: "The total combines interactive compute, table storage, and refresh compute on a standard warehouse.",
      run: ({ step }) => { step(900, (s) => { s.focus = []; }); },
    },
  ],
});
