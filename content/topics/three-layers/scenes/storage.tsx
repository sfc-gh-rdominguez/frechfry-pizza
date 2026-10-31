import { Database, FileText, Zap } from "lucide-react";
import { Callout, Node, Partitions, type CellState } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// Database storage: loaded rows are reorganized into compressed, columnar
// micro-partitions in cloud storage, with metadata kept for each one. Any
// warehouse reads them from there.

type Stage = "empty" | "loaded" | "organized";
type S = Base & { stage: Stage; meta: boolean; read: boolean };

const N = 16;
// Synthetic order-id ranges, one per micro-partition
const RANGES = Array.from({ length: N }, (_, i) => `o${i * 50 + 1}`);

const cells = (s: S) => Array.from({ length: N }, (_, i) => ({
  id: `c${i}`,
  state: (s.stage === "loaded" ? "new" : s.read ? "scanned" : "idle") as CellState,
  label: s.meta ? RANGES[i] : undefined,
}));

export default defineScene<S>({
  id: "tl-storage",
  title: "Database storage",
  seed: 101,
  grid: { cols: 12, rows: 6.6 },
  init: () => ({ stage: "empty", meta: false, read: false }),
  actors: {
    files: { role: "source", at: [0, 1.0, 2.5, 2.2], view: () => <Node icon={FileText} title="Loaded data" sub="rows from files" /> },
    table: {
      role: "flow",
      at: [3.3, 0, 5.2, 4.2],
      when: (s) => s.stage !== "empty",
      view: (s) => (
        <Partitions title="ORDERS" sub={s.stage === "loaded" ? "rows arriving" : "16 micro-partitions in cloud storage"} cols={8} cells={cells(s)}
                    badges={s.stage === "organized" ? [{ label: "columnar" }, { label: "compressed" }] : undefined} />
      ),
    },
    empty: {
      role: "flow",
      at: [3.3, 0, 5.2, 4.2],
      when: (s) => s.stage === "empty",
      view: () => <Node icon={Database} title="ORDERS" sub="a Snowflake table, empty" />,
    },
    wh: { role: "consumer", at: [9.3, 0.8, 2.7, 2.7], view: (s) => <Node icon={Zap} title="A warehouse" sub="queries ORDERS" status={s.read ? { label: "reading", tone: "blue" } : undefined} /> },
    note: {
      role: "aside",
      at: [0, 4.7, 12, 1.8],
      when: (s) => s.meta,
      view: () => <Callout title="Kept for every micro-partition" t="sky">The range of values in each column, the number of distinct values, and other properties used for optimization.</Callout>,
    },
  },
  wires: [
    { from: "files", to: "empty", when: (s) => s.stage === "empty" },
    { from: "files", to: "table", when: (s) => s.stage !== "empty" },
    { from: "table", to: "wh", when: (s) => s.stage !== "empty" },
  ],
  beats: [
    {
      id: "load",
      label: "Load",
      caption: "Rows loaded into a Snowflake table are written to cloud storage that Snowflake manages.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["files", "empty"]; });
        send("files", "empty", "rows", { ms: 800, arrive: (s) => { s.stage = "loaded"; s.focus = ["files", "table"]; } });
      },
    },
    {
      id: "organize",
      label: "Reorganize",
      caption: "Snowflake reorganizes the data into its compressed, columnar format, divided into micro-partitions.",
      run: ({ step }) => {
        step(900, (s) => { s.stage = "organized"; s.focus = ["table"]; s.nods = ["table"]; });
      },
    },
    {
      id: "metadata",
      label: "Metadata",
      caption: "For each micro-partition, Snowflake records metadata such as the range of values in each column.",
      run: ({ step }) => {
        step(900, (s) => { s.meta = true; s.focus = ["table", "note"]; });
      },
    },
    {
      id: "read",
      label: "Read",
      caption: "A warehouse that queries the table reads its micro-partitions from storage.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["table", "wh"]; });
        send("wh", "table", "SELECT", { request: true, ms: 600 });
        send("table", "wh", "micro-partitions", { ms: 800, arrive: (s) => { s.read = true; s.nods = ["wh"]; } });
        step(500, (s) => { s.focus = []; });
      },
    },
  ],
});
