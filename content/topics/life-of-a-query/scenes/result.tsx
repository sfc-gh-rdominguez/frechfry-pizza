import { Archive, Database, User, Zap } from "lucide-react";
import { Callout, Node } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// A query's result is persisted for 24 hours. Repeating exactly the same query
// while the data is unchanged returns the persisted result without executing
// the query; a different query text, or changed data, runs it again.

type S = Base & { persisted: boolean; changed: boolean; executions: number; reused: number; last: "" | "ran" | "reused" };

export default defineScene<S>({
  id: "lq-result",
  title: "Persisted query results",
  seed: 204,
  grid: { cols: 12, rows: 6.2 },
  init: () => ({ persisted: false, changed: false, executions: 0, reused: 0, last: "" }),
  actors: {
    table: {
      role: "source",
      at: [0, 0.6, 2.7, 2.6],
      view: (s) => <Node icon={Database} title="ORDERS" sub="table data" status={s.changed ? { label: "rows inserted", tone: "peach" } : { label: "unchanged", tone: "overlay" }} />,
    },
    wh: {
      role: "flow",
      at: [3.4, 0.6, 2.8, 2.6],
      view: (s) => <Node icon={Zap} title="Warehouse" sub="executes queries" t={s.last === "ran" ? "blue" : undefined} badges={[{ label: `${s.executions} execution${s.executions === 1 ? "" : "s"}` }]} />,
    },
    result: {
      role: "flow",
      at: [6.9, 0.6, 2.8, 2.6],
      view: (s) => <Node icon={Archive} title="Persisted result" sub={s.persisted ? "kept for 24 hours" : "none yet"} t={s.last === "reused" ? "green" : undefined} badges={[{ label: `${s.reused} reused`, tone: s.reused ? "green" : undefined }]} />,
    },
    user: { role: "consumer", at: [10.3, 0.6, 1.7, 2.6], view: () => <Node icon={User} title="Analyst" /> },
    rules: {
      role: "aside",
      at: [0, 3.8, 12, 2.2],
      view: () => (
        <Callout title="Reuse requires, among other conditions" t="overlay">
          the query text matches exactly · the table data hasn't changed · no non-reusable functions such as RANDOM() · the role has the required privileges
        </Callout>
      ),
    },
  },
  wires: [
    { from: "table", to: "wh" },
    { from: "wh", to: "result" },
    { from: "result", to: "user" },
  ],
  beats: [
    {
      id: "first",
      label: "First run",
      caption: "The first run executes on the warehouse, and its result is persisted for 24 hours.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["table", "wh", "user"]; });
        send("user", "wh", "SELECT", { request: true, ms: 650 });
        send("table", "wh", "data", { ms: 550, arrive: (s) => { s.executions = 1; s.last = "ran"; } });
        send("wh", "result", "result", { ms: 550, tone: "green", arrive: (s) => { s.persisted = true; s.focus = ["wh", "result", "user"]; } });
        send("result", "user", "result", { ms: 500, tone: "green" });
      },
    },
    {
      id: "repeat",
      label: "Same query",
      caption: "Repeating exactly the same query returns the persisted result, and the warehouse does not execute it again.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["result", "user"]; s.last = ""; });
        send("user", "result", "same SELECT", { request: true, ms: 600 });
        send("result", "user", "result", { ms: 500, tone: "green", arrive: (s) => { s.reused = 1; s.last = "reused"; s.nods = ["result"]; } });
      },
    },
    {
      id: "different",
      label: "Different text",
      caption: "A query whose text differs, even only in letter case or a table alias, does not reuse the result and runs again.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["wh", "user", "rules"]; s.last = ""; });
        send("user", "wh", "select …", { request: true, ms: 650, tone: "peach" });
        send("table", "wh", "data", { ms: 550, arrive: (s) => { s.executions = 2; s.last = "ran"; } });
        send("wh", "result", "result", { ms: 500, tone: "green" });
      },
    },
    {
      id: "changed",
      label: "Data changes",
      caption: "Once the table's data has changed, the earlier result is no longer reused, and the query executes again.",
      run: ({ step, send }) => {
        step(700, (s) => { s.changed = true; s.focus = ["table"]; s.last = ""; s.nods = ["table"]; });
        send("user", "wh", "same SELECT", { request: true, ms: 650 });
        send("table", "wh", "new data", { ms: 550, tone: "peach", arrive: (s) => { s.executions = 3; s.last = "ran"; } });
        send("wh", "result", "new result", { ms: 500, tone: "green", arrive: (s) => { s.focus = []; } });
      },
    },
  ],
});
