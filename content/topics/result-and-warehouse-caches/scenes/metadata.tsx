import { FileText, User } from "lucide-react";
import { Callout, Node, Partitions, type CellState } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// Micro-partition metadata lets some table maintenance skip rewriting data:
// dropping a column doesn't rewrite micro-partitions, and deleting all rows is
// a metadata-only operation.

type S = Base & { op: "" | "drop" | "delete"; dropped: boolean; deleted: boolean };

const cells = (s: S) => Array.from({ length: 18 }, (_, i) => ({ id: `c${i}`, state: (s.op ? "idle" : "match") as CellState }));

export default defineScene<S>({
  id: "rc-meta",
  title: "Operations answered from metadata",
  seed: 404,
  grid: { cols: 12, rows: 6.2 },
  init: () => ({ op: "", dropped: false, deleted: false }),
  actors: {
    table: {
      role: "source",
      at: [0, 0, 4.6, 3.8],
      view: (s) => <Partitions title="ORDERS" sub={s.deleted ? "all rows deleted" : s.dropped ? "column dropped" : "18 micro-partitions"} cols={6} cells={cells(s)}
        footer={s.op ? "no micro-partitions rewritten" : "metadata kept for each"} />,
    },
    meta: {
      role: "flow",
      at: [5.2, 0.4, 3.2, 3.0],
      view: (s) => <Node icon={FileText} title="Metadata" sub="per micro-partition" t={s.op ? "blue" : undefined}
        badges={[{ label: "value ranges" }, { label: "distinct values" }]} />,
    },
    user: {
      role: "consumer",
      at: [9.0, 0.4, 3.0, 3.0],
      view: (s) => <Node icon={User} title="Admin" sub={s.op === "delete" ? "DELETE FROM orders" : s.op === "drop" ? "DROP COLUMN note" : "maintains ORDERS"} status={s.op ? { label: "done", tone: "green" } : undefined} />,
    },
    callout: {
      role: "aside",
      at: [0, 4.4, 12, 1.6],
      when: (s) => s.dropped,
      view: () => <Callout title="Dropped column data stays in storage" t="overlay">The drop doesn't rewrite the micro-partitions that hold the column, so its data remains in storage.</Callout>,
    },
  },
  wires: [{ from: "table", to: "meta" }, { from: "meta", to: "user" }],
  beats: [
    {
      id: "metadata",
      label: "Metadata",
      caption: "For every micro-partition, Snowflake stores metadata such as each column's range of values and the number of distinct values.",
      run: ({ step }) => {
        step(900, (s) => { s.focus = ["table", "meta"]; s.nods = ["meta"]; });
      },
    },
    {
      id: "drop",
      label: "Drop a column",
      caption: "Dropping a column doesn't rewrite the micro-partitions that contain it.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["meta", "user"]; });
        send("user", "meta", "ALTER TABLE", { request: true, ms: 650 });
        step(700, (s) => { s.op = "drop"; s.dropped = true; s.focus = ["table", "meta", "user", "callout"]; });
      },
    },
    {
      id: "delete",
      label: "Delete all rows",
      caption: "Deleting all rows from a table is a metadata-only operation.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["meta", "user"]; });
        send("user", "meta", "DELETE", { request: true, ms: 650 });
        step(800, (s) => { s.op = "delete"; s.deleted = true; s.focus = []; s.nods = ["meta"]; });
      },
    },
  ],
});
