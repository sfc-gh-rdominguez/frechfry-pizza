import { Database, FolderOpen, Table2, User, Zap } from "lucide-react";
import { Checklist, Node, type ChecklistItem } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// To query SALES_DB.RAW.ORDERS a role needs, at minimum, USAGE on the
// database, USAGE on the schema, SELECT on the table, and USAGE on a
// warehouse to run the query. One missing grant denies the query.

type Key = "db" | "schema" | "table" | "wh";
type S = Base & { held: Record<Key, boolean>; checked: boolean; operate: boolean; result: "none" | "denied" | "allowed" };

const labels: Record<Key, string> = { db: "USAGE on SALES_DB", schema: "USAGE on RAW", table: "SELECT on ORDERS", wh: "USAGE on REPORT_WH" };
const items = (s: S): ChecklistItem[] =>
  (Object.keys(labels) as Key[]).map((k): ChecklistItem => ({
    id: k,
    label: labels[k],
    mark: !s.checked ? "·" : s.held[k] ? "✓" : "✕",
    tone: !s.checked ? undefined : s.held[k] ? "green" : "red",
    dim: !s.checked,
  })).concat(s.operate ? [{ id: "op", label: "OPERATE on REPORT_WH: not needed", mark: "–", tone: "overlay" as const, dim: false }] : []);

export default defineScene<S>({
  id: "ac-levels",
  title: "A privilege at every level",
  seed: 603,
  grid: { cols: 12, rows: 7.6 },
  init: () => ({ held: { db: true, schema: false, table: true, wh: true }, checked: false, operate: false, result: "none" }),
  actors: {
    db: { role: "source", at: [0, 0, 3, 1.8], view: () => <Node icon={Database} title="SALES_DB" sub="database" /> },
    schema: { role: "source", at: [0, 1.9, 3, 1.8], view: () => <Node icon={FolderOpen} title="RAW" sub="schema" /> },
    table: { role: "source", at: [0, 3.8, 3, 1.8], view: () => <Node icon={Table2} title="ORDERS" sub="table" /> },
    wh: {
      role: "source",
      at: [0, 5.7, 3, 1.8],
      view: () => <Node icon={Zap} title="REPORT_WH" sub="warehouse" t="peach" />,
    },
    services: {
      role: "flow",
      at: [3.9, 1.2, 4.8, 5],
      view: (s) => <Checklist title="Cloud services" sub="privileges of the active role" items={items(s)} t="sky" />,
    },
    user: {
      role: "consumer",
      at: [9.2, 2.3, 2.8, 2.6],
      view: (s) => <Node icon={User} title="Analyst" sub="active role ANALYST" status={s.result === "allowed" ? { label: "allowed", tone: "green" } : s.result === "denied" ? { label: "denied", tone: "red" } : undefined} />,
    },
  },
  wires: [
    { from: "db", to: "services" },
    { from: "schema", to: "services" },
    { from: "table", to: "services" },
    { from: "wh", to: "services" },
    { from: "services", to: "user" },
  ],
  beats: [
    {
      id: "denied",
      label: "One missing",
      caption: "ANALYST has SELECT on ORDERS but no USAGE on schema RAW, so the query is denied.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["services", "user", "schema"]; });
        send("user", "services", "SELECT … FROM orders", { request: true, ms: 800, tone: "sky", arrive: (s) => { s.checked = true; s.result = "denied"; s.shakes = ["user"]; } });
      },
    },
    {
      id: "allowed",
      label: "Every level",
      caption: "With USAGE on the database and schema, SELECT on the table and USAGE on a warehouse, the query runs.",
      run: ({ step, send }) => {
        step(400, (s) => { s.held.schema = true; s.checked = false; s.result = "none"; s.focus = ["schema", "services"]; s.nods = ["schema"]; });
        send("user", "services", "SELECT … FROM orders", { request: true, ms: 800, tone: "sky", arrive: (s) => { s.checked = true; s.focus = ["services", "user"]; } });
        send("services", "user", "result", { ms: 600, tone: "green", arrive: (s) => { s.result = "allowed"; s.nods = ["user"]; } });
      },
    },
    {
      id: "warehouse",
      label: "Warehouse privileges",
      caption: "USAGE lets ANALYST run queries on REPORT_WH; suspending or resuming it would need OPERATE.",
      run: ({ step }) => {
        step(800, (s) => { s.operate = true; s.focus = ["wh"]; s.nods = ["wh"]; });
        step(400, (s) => { s.focus = []; });
      },
    },
  ],
});
