import { Archive, Database, User, Zap } from "lucide-react";
import { Callout, Node } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// Two caches, two places. Each warehouse keeps its own cache of the table data
// it has read; a second warehouse starts without it. The persisted result is
// the query's result, and returning it bypasses execution on any warehouse.

type S = Base & { qCache: boolean; bCache: boolean; persisted: boolean; reused: boolean; active: "" | "q" | "b" };

export default defineScene<S>({
  id: "rc-where",
  title: "Where each cache lives",
  seed: 401,
  grid: { cols: 12, rows: 7.4 },
  init: () => ({ qCache: false, bCache: false, persisted: false, reused: false, active: "" }),
  actors: {
    table: { role: "source", at: [0, 1.6, 2.4, 2.4], view: () => <Node icon={Database} title="ORDERS" sub="table in storage" /> },
    qwh: {
      role: "flow",
      at: [3.0, 0, 3.1, 2.6],
      view: (s) => <Node icon={Zap} title="QUERY_WH" sub="warehouse" t={s.active === "q" ? "blue" : undefined}
        badges={[{ label: s.qCache ? "cache: ORDERS data" : "cache: empty", tone: s.qCache ? "teal" : "overlay" }]} />,
    },
    bwh: {
      role: "flow",
      at: [3.0, 3.1, 3.1, 2.6],
      view: (s) => <Node icon={Zap} title="BI_WH" sub="warehouse" t={s.active === "b" ? "blue" : undefined}
        badges={[{ label: s.bCache ? "cache: ORDERS data" : "cache: empty", tone: s.bCache ? "teal" : "overlay" }]} />,
    },
    result: {
      role: "flow",
      at: [6.6, 1.6, 3.0, 2.6],
      view: (s) => <Node icon={Archive} title="Persisted result" sub={s.persisted ? "the query's result" : "none yet"} t={s.reused ? "green" : undefined}
        badges={s.reused ? [{ label: "not executed", tone: "green" }] : undefined} />,
    },
    user: { role: "consumer", at: [10.0, 1.7, 2.0, 2.4], view: () => <Node icon={User} title="Analyst" /> },
    note: {
      role: "aside",
      at: [0, 6.1, 12, 1.2],
      view: (s) => s.reused
        ? <Callout title="Persisted result: holds a result, checked against the role's privileges" t="green" />
        : <Callout title="Warehouse cache: holds table data, only for queries on that warehouse" t="teal" />,
    },
  },
  wires: [
    { from: "table", to: "qwh" },
    { from: "table", to: "bwh" },
    { from: "qwh", to: "result" },
    { from: "bwh", to: "result" },
    { from: "result", to: "user" },
  ],
  beats: [
    {
      id: "warehouse",
      label: "One warehouse",
      caption: "QUERY_WH reads ORDERS from storage and keeps that table data in its own cache.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["table", "qwh", "user"]; s.active = "q"; });
        send("user", "qwh", "query", { request: true, ms: 600 });
        send("table", "qwh", "table data", { ms: 650, arrive: (s) => { s.qCache = true; s.nods = ["qwh"]; } });
        send("qwh", "result", "result", { ms: 500, tone: "green" });
        send("result", "user", "result", { ms: 450, tone: "green", arrive: (s) => { s.persisted = true; } });
      },
    },
    {
      id: "another",
      label: "Another warehouse",
      caption: "A query on BI_WH reads ORDERS from storage too, because QUERY_WH's cache is not shared with it.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["table", "bwh", "qwh"]; s.active = "b"; });
        send("user", "bwh", "other query", { request: true, ms: 600 });
        send("table", "bwh", "table data", { ms: 650, arrive: (s) => { s.bCache = true; s.nods = ["bwh"]; } });
        send("bwh", "result", "result", { ms: 500, tone: "green", arrive: (s) => { s.active = ""; } });
      },
    },
    {
      id: "result",
      label: "Persisted result",
      caption: "Repeating the first query returns its persisted result, and neither warehouse executes it.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["result", "user"]; s.active = ""; });
        send("user", "result", "same query", { request: true, ms: 600 });
        send("result", "user", "result", { ms: 500, tone: "green", arrive: (s) => { s.reused = true; s.nods = ["result"]; } });
      },
    },
    {
      id: "privileges",
      label: "Privileges",
      caption: "Reuse is checked against the role asking: it needs access privileges on every table the cached query used.",
      run: ({ step }) => {
        step(900, (s) => { s.focus = ["result", "note"]; });
        step(400, (s) => { s.focus = []; });
      },
    },
  ],
});
