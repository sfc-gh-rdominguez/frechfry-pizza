import { LayoutDashboard, Zap } from "lucide-react";
import { Node, Partitions, Query } from "@/components/actors";
import type { CellState } from "@/components/actors";
import { defineScene, type Base, type Tone } from "@/lib/engine/scene";

// Creating an interactive warehouse with TABLES (...) and attaching another
// table with ADD TABLES. Both start cache warming. Warming does not block
// queries; partitions a query needs are warmed first.

type S = Base & {
  wh: "none" | "running";
  orders: CellState[]; customers: CellState[];
  attached: string[];
  q?: { rows: number; note: { label: string; tone: Tone } };
  sql: string;
};

const N = 16;
const cold = (): CellState[] => Array.from({ length: N }, () => "cold");
const warmth = (s: S) => {
  const all = [...(s.attached.includes("orders") ? s.orders : []), ...(s.attached.includes("customers") ? s.customers : [])];
  return all.length ? all.filter((c) => c === "warm" || c === "match").length / all.length : 0;
};
const warmSome = (cells: CellState[], idx: number[]) => cells.map((c, i) => (idx.includes(i) ? "warm" : c));

export default defineScene<S>({
  id: "iw-warm",
  title: "Creating a warehouse and warming its cache",
  seed: 31,
  grid: { cols: 12, rows: 7.0 },
  init: () => ({ wh: "none", orders: cold(), customers: cold(), attached: [], sql: "" }),
  actors: {
    ddl: {
      role: "aside",
      at: [4.9, 3.6, 4.2, 3.2],
      view: (s) => <Query title="DDL" sql={s.sql || "—"} count={s.attached.length} unit="attached" />,
    },
    app: { role: "consumer", at: [9.4, 0.2, 2.6, 2.3], view: () => <Node icon={LayoutDashboard} title="Dashboard" sub="tenant t4" /> },
    iwh: {
      role: "flow",
      at: [4.9, 0.2, 4.2, 3.0],
      view: (s) => {
        const w = warmth(s);
        return (
          <Node icon={Zap} title="interactive_demo" t={s.wh === "running" ? "blue" : undefined}
                status={s.wh === "none" ? { label: "not created", tone: "overlay" } : w >= 1 ? { label: "warm", tone: "green" } : s.attached.length ? { label: "warming", tone: "yellow" } : { label: "running", tone: "green" }}
                meter={{ value: w, label: "cache", tone: "teal" }} />
        );
      },
    },
    orders: {
      role: "source",
      at: [0, 0, 4.5, 2.9],
      when: (s) => s.wh === "running",
      view: (s) => <Partitions title="ORDERS" sub={s.attached.includes("orders") ? "attached" : "not attached"} cols={8}
                               cells={s.orders.map((state, i) => ({ id: `o${i}`, state }))} legend={["cold", "warm", "match"]} />,
    },
    customers: {
      role: "source",
      at: [0, 3.3, 4.5, 2.9],
      when: (s) => s.attached.includes("customers"),
      view: (s) => <Partitions title="CUSTOMERS" sub="attached with ADD TABLES" cols={8} cells={s.customers.map((state, i) => ({ id: `c${i}`, state }))} />,
    },
    result: {
      role: "consumer",
      at: [9.4, 2.8, 2.6, 2.8],
      when: (s) => !!s.q,
      view: (s) => <Node icon={LayoutDashboard} title={`${s.q!.rows} rows`} sub="result" status={s.q!.note} />,
    },
  },
  wires: [
    { from: "ddl", to: "iwh" },
    { from: "orders", to: "iwh", when: (s) => s.attached.includes("orders") },
    { from: "customers", to: "iwh", when: (s) => s.attached.includes("customers") },
    { from: "iwh", to: "app" },
  ],
  beats: [
    {
      id: "create",
      label: "Create with TABLES",
      caption: "The warehouse is created with ORDERS in its TABLES clause, and warming of ORDERS begins.",
      run: ({ send, step }) => {
        step(300, (s) => { s.focus = ["ddl", "iwh"]; s.sql = "CREATE INTERACTIVE WAREHOUSE interactive_demo\n  TABLES (orders)\n  WAREHOUSE_SIZE = 'XSMALL';"; });
        send("ddl", "iwh", "CREATE", { ms: 700, arrive: (s) => { s.wh = "running"; s.nods = ["iwh"]; } });
        step(400, (s) => { s.attached = ["orders"]; s.focus = ["ddl", "iwh", "orders"]; });
        step(600, (s) => { s.orders = warmSome(s.orders, [0, 1, 2]); });
        step(600, (s) => { s.orders = warmSome(s.orders, [3, 4, 5]); });
      },
    },
    {
      id: "query-first",
      label: "Queries first",
      caption: "A query arrives mid-warm; the micro-partitions it needs are fetched and cached ahead of the rest.",
      run: ({ send, step }) => {
        step(300, (s) => { s.focus = ["app", "iwh", "orders"]; });
        send("app", "iwh", "t4", { ms: 700, tone: "teal", request: true });
        send("iwh", "orders", "fetch", { ms: 600, request: true, tone: "yellow", arrive: (s) => { s.orders = s.orders.map((c, i) => (i === 11 || i === 12 ? "match" : c)); } });
        step(700, (s) => { s.q = { rows: 20, note: { label: "remote reads", tone: "yellow" } }; s.focus = ["app", "iwh", "orders", "result"]; });
        step(500, (s) => { s.orders = s.orders.map((c) => (c === "match" ? "warm" : c)); });
      },
    },
    {
      id: "add",
      label: "ADD TABLES",
      caption: "ALTER WAREHOUSE … ADD TABLES attaches CUSTOMERS, and both tables continue warming.",
      run: ({ send, step }) => {
        step(300, (s) => { s.focus = ["ddl", "iwh", "orders", "customers"]; s.q = undefined; s.sql = "ALTER WAREHOUSE interactive_demo\n  ADD TABLES (customers);"; });
        send("ddl", "iwh", "ADD", { ms: 600, arrive: (s) => { s.attached = ["orders", "customers"]; } });
        for (let k = 0; k < 3; k++) {
          step(450, (s) => {
            s.orders = warmSome(s.orders, [6 + k * 3, 7 + k * 3, 8 + k * 3].filter((i) => i < N));
            s.customers = warmSome(s.customers, [k * 4, k * 4 + 1, k * 4 + 2, k * 4 + 3]);
          });
        }
      },
    },
    {
      id: "warm",
      label: "Fully warm",
      caption: "With both tables cached, the same query reads locally and returns quickly.",
      run: ({ send, step }) => {
        step(400, (s) => { s.orders = s.orders.map(() => "warm"); s.customers = s.customers.map(() => "warm"); s.focus = ["app", "iwh", "orders", "customers", "result"]; s.nods = ["iwh"]; });
        send("app", "iwh", "t4", { ms: 600, tone: "teal", request: true });
        step(700, (s) => { s.orders = s.orders.map((c, i) => (i === 11 || i === 12 ? "match" : c)); s.q = { rows: 20, note: { label: "from cache", tone: "green" } }; s.nods = ["result"]; });
      },
    },
  ],
});
