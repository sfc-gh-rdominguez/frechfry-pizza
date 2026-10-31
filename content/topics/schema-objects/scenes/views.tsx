import { Eye, Layers } from "lucide-react";
import { Node, Query, Table } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// A table stores rows. A view is a named query that stores nothing and runs
// when referenced; a secure view hides its definition; a materialized view
// stores its results. Rows are synthetic.

type Src = "none" | "view" | "mv";
type S = Base & { secure: boolean; mv: boolean; from: Src; count: number };

const ROWS = [
  { id: "r1", cells: ["1001", "EU", "40"] },
  { id: "r2", cells: ["1002", "US", "25"] },
  { id: "r3", cells: ["1003", "EU", "12"] },
  { id: "r4", cells: ["1004", "APAC", "60"] },
];

export default defineScene<S>({
  id: "so-views",
  title: "Tables and views",
  seed: 311,
  grid: { cols: 12, rows: 6.6 },
  init: () => ({ secure: false, mv: false, from: "none", count: 0 }),
  actors: {
    orders: {
      role: "source",
      at: [0, 0.8, 4.2, 4.6],
      view: (s) => (
        <Table title="ORDERS" sub="table · stores rows" columns={["id", "region", "amount"]}
               rows={ROWS.map((r) => ({ ...r, t: s.from === "view" && r.cells[1] === "EU" ? ("blue" as const) : undefined }))} />
      ),
    },
    view: {
      role: "flow",
      at: [5.0, 0, 2.9, 3.4],
      view: (s) => (
        <Node icon={Eye} title="ORDERS_EU" sub="view · stores no rows"
              badges={s.secure ? [{ label: "secure", tone: "mauve" }] : undefined}
              status={s.secure ? { label: "definition hidden", tone: "mauve" } : s.from === "view" ? { label: "query runs", tone: "blue" } : undefined} />
      ),
    },
    mv: {
      role: "flow",
      at: [5.0, 3.7, 2.9, 2.8],
      when: (s) => s.mv,
      view: (s) => <Node icon={Layers} title="ORDERS_MV" sub="materialized view" badges={[{ label: "results stored", tone: "peach" }]} status={s.from === "mv" ? { label: "read", tone: "blue" } : undefined} />,
    },
    query: {
      role: "consumer",
      at: [8.4, 1.4, 3.6, 3.6],
      when: (s) => s.from !== "none" || s.secure,
      view: (s) => <Query title={s.from === "mv" ? "ORDERS_MV" : "ORDERS_EU"} sql={s.from === "mv" ? "SELECT * FROM orders_mv" : "SELECT * FROM orders_eu"} count={s.count} unit="rows" />,
    },
  },
  wires: [
    { from: "orders", to: "view" },
    { from: "orders", to: "mv", when: (s) => s.mv },
    { from: "view", to: "query", when: (s) => s.from !== "none" || s.secure },
    { from: "mv", to: "query", when: (s) => s.mv },
  ],
  beats: [
    {
      id: "table",
      label: "Table",
      caption: "The table ORDERS stores its rows in Snowflake storage.",
      run: ({ step }) => { step(800, (s) => { s.focus = ["orders"]; s.nods = ["orders"]; }); },
    },
    {
      id: "view",
      label: "View",
      caption: "Querying the view ORDERS_EU runs its defining query against ORDERS at that moment.",
      run: ({ step, send }) => {
        step(400, (s) => { s.from = "view"; s.count = 0; s.focus = ["query", "view", "orders"]; });
        send("query", "view", "SELECT", { request: true, ms: 600 });
        send("view", "orders", "WHERE region = 'EU'", { request: true, ms: 700 });
        send("orders", "view", "2 rows", { ms: 600 });
        send("view", "query", "2 rows", { ms: 600, arrive: (s) => { s.count = 2; s.nods = ["query"]; } });
      },
    },
    {
      id: "secure",
      label: "Secure view",
      caption: "Defined as secure, ORDERS_EU shows its definition only to the role that owns it.",
      run: ({ step }) => { step(900, (s) => { s.secure = true; s.focus = ["view"]; s.nods = ["view"]; }); },
    },
    {
      id: "materialized",
      label: "Materialized",
      caption: "A materialized view stores its results, so the query reads them without recomputing.",
      run: ({ step, send }) => {
        step(500, (s) => { s.mv = true; s.focus = ["orders", "mv"]; });
        send("orders", "mv", "results", { ms: 700, arrive: (s) => { s.nods = ["mv"]; } });
        step(300, (s) => { s.from = "mv"; s.count = 0; s.focus = ["mv", "query"]; });
        send("query", "mv", "SELECT", { request: true, ms: 600 });
        send("mv", "query", "rows", { ms: 600, arrive: (s) => { s.count = 4; s.nods = ["query"]; } });
        step(400, (s) => { s.focus = []; });
      },
    },
  ],
});
