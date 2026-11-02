import { FileCode, ShieldCheck } from "lucide-react";
import { Checklist, ChecklistItem, Node } from "@/components/actors";
import { defineScene, type Base, type Tone } from "@/lib/engine/scene";

// What the CREATE MATERIALIZED VIEW reference allows for interactive views.
// Each beat submits one definition and records whether it is accepted.

type Attempt = { id: string; sql: string; label: string; ok: boolean };
type S = Base & { items: ChecklistItem[]; current?: Attempt };

const ATTEMPTS: Attempt[][] = [
  [{ id: "one", sql: "INTERACTIVE MV … FROM orders_it", label: "INTERACTIVE MV on one interactive table", ok: true }],
  [{ id: "std", sql: "INTERACTIVE MV … FROM orders_std", label: "INTERACTIVE MV on a standard table", ok: false }],
  [
    { id: "join", sql: "INTERACTIVE MV … JOIN …", label: "Joins in the definition", ok: false },
    { id: "having", sql: "… HAVING / ORDER BY", label: "HAVING or ORDER BY clauses", ok: false },
  ],
  [{ id: "chain", sql: "MV or DT … FROM mv_order_summary", label: "Interactive MV as source of another MV or a dynamic table", ok: false }],
  [{ id: "plain", sql: "MATERIALIZED VIEW … FROM orders_it", label: "Standard MV on an interactive table", ok: false }],
];

const CAPTIONS = [
  "An interactive materialized view over a single interactive table is accepted.",
  "An interactive materialized view cannot be based on a standard table.",
  "Joins are not supported, and the general materialized view rules also exclude HAVING and ORDER BY.",
  "An interactive materialized view cannot be the source of another materialized view or a dynamic table.",
  "A standard materialized view cannot use an interactive table as its source; the INTERACTIVE keyword is required.",
];
const IDS = ["single", "standard-base", "joins", "chain", "standard-mv"];
const LABELS = ["Single interactive table", "Standard base table", "Joins and clauses", "Chaining", "Standard MV"];

const mark = (ok: boolean): { mark: string; tone: Tone } => (ok ? { mark: "allowed", tone: "green" } : { mark: "not allowed", tone: "red" });

export default defineScene<S>({
  id: "mv-limits",
  title: "Limits on interactive materialized views",
  seed: 74,
  grid: { cols: 12, rows: 7.4 },
  layout: "aside-only",
  init: () => ({ items: [] }),
  actors: {
    stmt: {
      role: "flow",
      at: [0, 2.0, 3.4, 2.8],
      view: (s) => <Node icon={FileCode} title="CREATE …" sub={s.current?.sql ?? "materialized view definition"} t={s.current ? (s.current.ok ? "green" : "red") : undefined} />,
    },
    check: {
      role: "flow",
      at: [4.2, 2.0, 2.4, 2.8],
      view: (s) => <Node icon={ShieldCheck} title="Snowflake" sub="validates" status={s.current ? (s.current.ok ? { label: "created", tone: "green" } : { label: "rejected", tone: "red" }) : undefined} />,
    },
    list: { role: "aside", at: [7.2, 0, 4.8, 7.4], view: (s) => <Checklist title="Interactive MV rules" sub="CREATE MATERIALIZED VIEW reference" items={s.items} /> },
  },
  wires: [
    { from: "stmt", to: "check" },
    { from: "check", to: "list" },
  ],
  beats: ATTEMPTS.map((group, i) => ({
    id: IDS[i],
    label: LABELS[i],
    caption: CAPTIONS[i],
    run: ({ step, send }) => {
      for (const a of group) {
        step(400, (s) => { s.current = a; s.focus = ["stmt", "check", "list"]; });
        send("stmt", "check", a.ok ? "CREATE" : "CREATE", { ms: 700, tone: a.ok ? "green" : "red", arrive: (s) => { s[a.ok ? "nods" : "shakes"] = ["check"]; } });
        step(500, (s) => { s.items.push({ id: a.id, label: a.label, ...mark(a.ok) }); });
      }
      if (i === ATTEMPTS.length - 1) step(500, (s) => { s.focus = []; });
    },
  })),
});
