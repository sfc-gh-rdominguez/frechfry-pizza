import { Copy, Database, History } from "lucide-react";
import { Checklist, Node, type ChecklistItem } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// Dropping a table keeps it for its retention period. SHOW TABLES HISTORY lists
// it with a DROPPED_ON time, UNDROP TABLE restores it in place, and CREATE
// TABLE ... CLONE ... AT creates a new table from an earlier point.

type Status = "active" | "dropped" | "restored";
type S = Base & { status: Status; listed: boolean; cloned: boolean; done: string[] };

const CMDS: [string, string][] = [
  ["drop", "DROP TABLE orders;"],
  ["show", "SHOW TABLES HISTORY;"],
  ["undrop", "UNDROP TABLE orders;"],
  ["clone", "CREATE TABLE orders_fix CLONE orders AT(OFFSET => -3600);"],
];
const items = (s: S): ChecklistItem[] =>
  CMDS.map(([id, label]) => ({ id, label, mark: s.done.includes(id) ? "✓" : "·", tone: s.done.includes(id) ? "green" : undefined, dim: !s.done.includes(id) }));

export default defineScene<S>({
  id: "tr-undrop",
  title: "Dropping, restoring and cloning",
  seed: 302,
  grid: { cols: 12, rows: 5.8 },
  init: () => ({ status: "active", listed: false, cloned: false, done: [] }),
  actors: {
    table: {
      role: "source",
      at: [0, 0.2, 2.8, 2.4],
      view: (s) => (
        <Node icon={Database} title="ORDERS" sub="permanent table"
              status={s.status === "dropped" ? { label: "dropped", tone: "red" } : s.status === "restored" ? { label: "restored", tone: "green" } : { label: "active", tone: "overlay" }} />
      ),
    },
    history: {
      role: "flow",
      at: [3.4, 0.2, 3.8, 2.4],
      view: (s) => (
        <Node icon={History} title="Time Travel" sub="within the retention period" t={s.status === "dropped" ? "blue" : undefined}
              badges={s.status === "dropped" ? [{ label: s.listed ? "ORDERS · dropped_on shown" : "ORDERS kept", tone: "blue" }] : [{ label: "no dropped tables" }]} />
      ),
    },
    clone: {
      role: "flow",
      at: [3.4, 3.2, 3.8, 2.4],
      when: (s) => s.cloned,
      view: () => <Node icon={Copy} title="ORDERS_FIX" sub="ORDERS as of 1 hour ago" t="green" />,
    },
    analyst: { role: "consumer", at: [7.6, 0.2, 4.4, 5.4], view: (s) => <Checklist title="Analyst" sub="statements run" items={items(s)} /> },
  },
  wires: [
    { from: "table", to: "history" },
    { from: "history", to: "analyst" },
    { from: "table", to: "clone", when: (s) => s.cloned, dashed: true },
  ],
  beats: [
    {
      id: "drop",
      label: "Drop",
      caption: "A dropped table is retained in Time Travel for its data retention period instead of being removed.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["analyst", "table"]; });
        send("analyst", "table", "DROP TABLE", { request: true, ms: 800, tone: "red", arrive: (s) => { s.status = "dropped"; s.done = ["drop"]; s.shakes = ["table"]; } });
        send("table", "history", "dropped table", { ms: 700, arrive: (s) => { s.focus = ["table", "history"]; } });
      },
    },
    {
      id: "history",
      label: "List dropped",
      caption: "SHOW TABLES HISTORY includes the dropped table, with the time it was dropped.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["analyst", "history"]; });
        send("analyst", "history", "SHOW … HISTORY", { request: true, ms: 700 });
        send("history", "analyst", "dropped_on", { ms: 600, tone: "blue", arrive: (s) => { s.listed = true; s.done = ["drop", "show"]; } });
      },
    },
    {
      id: "undrop",
      label: "Undrop",
      caption: "UNDROP TABLE restores the table in place, in its most recent state before it was dropped.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["analyst", "history", "table"]; });
        send("analyst", "history", "UNDROP TABLE", { request: true, ms: 700, tone: "green" });
        step(800, (s) => { s.status = "restored"; s.done = ["drop", "show", "undrop"]; s.nods = ["table"]; s.focus = ["table"]; });
      },
    },
    {
      id: "clone",
      label: "Clone the past",
      caption: "CREATE TABLE … CLONE with AT creates a new table holding ORDERS as it was one hour earlier.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["analyst", "table"]; });
        send("analyst", "table", "CLONE … AT", { request: true, ms: 800 });
        step(200, (s) => { s.cloned = true; s.focus = ["table", "clone"]; });
        send("table", "clone", "earlier state", { ms: 700, tone: "green", arrive: (s) => { s.done = ["drop", "show", "undrop", "clone"]; s.nods = ["clone"]; } });
        step(500, (s) => { s.focus = []; });
      },
    },
  ],
});
