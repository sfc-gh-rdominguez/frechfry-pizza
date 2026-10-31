import { Archive, Database, User, Zap } from "lucide-react";
import { Checklist, Node, type ChecklistItem } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// Beyond exact text and unchanged rows, reuse needs every listed condition to
// hold. Each beat breaks one and the query executes again.

type Key = "parts" | "funcs" | "privs" | "param";
type S = Base & { broken: Key | ""; executions: number; table: string; role: string };

const ITEMS: { id: Key; label: string }[] = [
  { id: "parts", label: "micro-partitions not reclustered or consolidated" },
  { id: "funcs", label: "no non-reusable or external functions" },
  { id: "privs", label: "role has privileges on every table used" },
  { id: "param", label: "USE_CACHED_RESULT is not turned off" },
];

const items = (s: S): ChecklistItem[] => ITEMS.map((i) => s.broken === i.id
  ? { id: i.id, mark: "no", label: i.label, tone: "red" }
  : { id: i.id, mark: "ok", label: i.label, tone: "green", dim: !!s.broken });

export default defineScene<S>({
  id: "cc-reuse",
  title: "Conditions that prevent reuse",
  seed: 502,
  grid: { cols: 12, rows: 6.4 },
  init: () => ({ broken: "", executions: 1, table: "unchanged", role: "ANALYST" }),
  actors: {
    table: { role: "source", at: [0, 0.2, 2.4, 2.4], view: (s) => <Node icon={Database} title="ORDERS" sub={s.table} /> },
    wh: { role: "flow", at: [2.9, 0.2, 2.9, 2.4], view: (s) => <Node icon={Zap} title="QUERY_WH" sub="warehouse" badges={[{ label: `${s.executions} executions` }]} /> },
    result: { role: "flow", at: [6.3, 0.2, 2.9, 2.4], view: (s) => <Node icon={Archive} title="Persisted result" sub={s.broken ? "not reused" : "available"} t={s.broken ? undefined : "green"} /> },
    user: { role: "consumer", at: [9.7, 0.2, 2.3, 2.4], view: (s) => <Node icon={User} title="Analyst" sub={`role ${s.role}`} /> },
    list: { role: "aside", at: [0, 3.2, 12, 3.0], view: (s) => <Checklist title="Reuse also requires" items={items(s)} /> },
  },
  wires: [{ from: "table", to: "wh" }, { from: "wh", to: "result" }, { from: "result", to: "user" }],
  beats: [
    {
      id: "recluster",
      label: "Reclustered",
      caption: "Other rows changed and the table's micro-partitions were reclustered, so the result is not reused and the query executes again.",
      run: ({ step, send }) => {
        step(700, (s) => { s.broken = "parts"; s.table = "reclustered"; s.focus = ["table", "list"]; s.nods = ["table"]; });
        send("user", "wh", "same query", { request: true, ms: 600 });
        send("table", "wh", "data", { ms: 550, arrive: (s) => { s.executions += 1; } });
        send("wh", "result", "new result", { ms: 500, tone: "green" });
      },
    },
    {
      id: "functions",
      label: "Functions",
      caption: "A query that calls RANDOM() could return something different on every run, so it executes each time.",
      run: ({ step, send }) => {
        step(400, (s) => { s.broken = "funcs"; s.table = "unchanged"; s.focus = ["wh", "list"]; });
        send("user", "wh", "… RANDOM() …", { request: true, ms: 600, tone: "peach" });
        send("table", "wh", "data", { ms: 550, arrive: (s) => { s.executions += 1; } });
        send("wh", "result", "result", { ms: 500, tone: "green" });
      },
    },
    {
      id: "privileges",
      label: "Privileges",
      caption: "A role without privileges on ORDERS cannot reuse the result that another role produced.",
      run: ({ step, send }) => {
        step(500, (s) => { s.broken = "privs"; s.role = "INTERN"; s.focus = ["result", "user", "list"]; });
        send("user", "result", "same query", { request: true, ms: 600 });
        step(700, (s) => { s.shakes = ["result"]; });
      },
    },
    {
      id: "parameter",
      label: "Turned off",
      caption: "With USE_CACHED_RESULT set to FALSE, the identical query executes again.",
      run: ({ step, send }) => {
        step(400, (s) => { s.broken = "param"; s.role = "ANALYST"; s.focus = ["wh", "list"]; });
        send("user", "wh", "same query", { request: true, ms: 600 });
        send("table", "wh", "data", { ms: 550, arrive: (s) => { s.executions += 1; } });
        send("wh", "result", "result", { ms: 500, tone: "green", arrive: (s) => { s.focus = []; } });
      },
    },
  ],
});
