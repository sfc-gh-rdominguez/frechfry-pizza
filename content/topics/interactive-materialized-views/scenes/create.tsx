import { LayoutDashboard } from "lucide-react";
import { Node, Table, type TableRow } from "@/components/actors";
import { Callout } from "@/components/actors";
import { defineScene, type Base, type Tone } from "@/lib/engine/scene";

// Pre-aggregation: many detail rows in an interactive table collapse into one
// stored row per region in an interactive materialized view.

type Order = { id: string; region: string; qty: number; paid: number };
type Agg = { region: string; qty: number; paid: number };
type S = Base & { orders: Order[]; tint: boolean; mv?: Agg[]; sql: boolean; stored: boolean; folded: string[] };

const REGIONS: Record<string, Tone> = { EMEA: "blue", AMER: "green", APAC: "mauve" };
const ORDERS: Order[] = [
  { id: "o1", region: "EMEA", qty: 2, paid: 40 },
  { id: "o2", region: "AMER", qty: 1, paid: 25 },
  { id: "o3", region: "APAC", qty: 4, paid: 88 },
  { id: "o4", region: "EMEA", qty: 3, paid: 51 },
  { id: "o5", region: "AMER", qty: 5, paid: 95 },
  { id: "o6", region: "EMEA", qty: 1, paid: 19 },
  { id: "o7", region: "APAC", qty: 2, paid: 42 },
  { id: "o8", region: "AMER", qty: 2, paid: 36 },
];

const sum = (region: string): Agg => {
  const rs = ORDERS.filter((o) => o.region === region);
  return { region, qty: rs.reduce((a, o) => a + o.qty, 0), paid: rs.reduce((a, o) => a + o.paid, 0) };
};

export default defineScene<S>({
  id: "mv-create",
  title: "Pre-aggregating an interactive table",
  seed: 71,
  grid: { cols: 12, rows: 6.4 },
  init: () => ({ orders: [], tint: false, sql: false, stored: false, folded: [] }),
  actors: {
    orders: {
      role: "source",
      at: [0, 0, 4.2, 6.4],
      view: (s) => (
        <Table title="ORDERS" sub="interactive table, detail rows" badges={[{ label: "Interactive" }]} columns={["id", "region", "quantity", "net_paid"]}
               rows={s.orders.map((o): TableRow => ({ id: o.id, cells: [o.id, o.region, String(o.qty), String(o.paid)], t: s.tint ? REGIONS[o.region] : undefined, ghost: s.folded.includes(o.region) }))}
               footer={`${s.orders.length} rows`} />
      ),
    },
    sql: {
      role: "aside",
      at: [4.8, 0, 7.2, 2.3],
      when: (s) => s.sql,
      view: () => (
        <Callout title="CREATE INTERACTIVE MATERIALIZED VIEW" t="blue">
          mv_order_summary AS SELECT region, SUM(quantity), SUM(net_paid) FROM orders GROUP BY region
        </Callout>
      ),
    },
    mv: {
      role: "flow",
      at: [4.8, 2.8, 4.4, 3.4],
      when: (s) => !!s.mv,
      view: (s) => (
        <Table title="MV_ORDER_SUMMARY" sub="interactive materialized view" columns={["region", "total_quantity", "total_net_paid"]}
               badges={s.stored ? [{ label: "Interactive" }, { label: "stored results", tone: "green" }] : [{ label: "Interactive" }]}
               rows={s.mv!.map((a): TableRow => ({ id: a.region, cells: [a.region, String(a.qty), String(a.paid)], t: REGIONS[a.region] }))}
               footer={s.mv!.length ? `${s.mv!.length} rows` : undefined} empty="Computing…" />
      ),
    },
    app: {
      role: "consumer",
      at: [9.8, 2.8, 2.2, 3.4],
      when: (s) => s.stored,
      view: () => <Node icon={LayoutDashboard} title="Queries" sub="read stored rows" />,
    },
  },
  wires: [
    { from: "orders", to: "mv", when: (s) => !!s.mv },
    { from: "mv", to: "app", when: (s) => s.stored },
  ],
  beats: [
    {
      id: "detail",
      label: "Detail rows",
      caption: "The interactive table holds one row per order.",
      run: ({ step }) => {
        for (const o of ORDERS) step(180, (s) => { s.orders.push(o); });
        step(500, (s) => { s.focus = ["orders"]; });
      },
    },
    {
      id: "define",
      label: "Define the view",
      caption: "The view groups the orders by region and sums two columns.",
      run: ({ step }) => { step(1000, (s) => { s.sql = true; s.tint = true; s.focus = ["orders", "sql"]; }); },
    },
    {
      id: "compute",
      label: "Rows collapse",
      caption: "Eight detail rows collapse into three aggregate rows, one per region.",
      run: ({ step, send }) => {
        step(400, (s) => { s.mv = []; s.focus = ["orders", "mv"]; });
        for (const r of Object.keys(REGIONS)) {
          const n = ORDERS.filter((o) => o.region === r).length;
          send("orders", "mv", `${n} × ${r}`, { ms: 700, tone: REGIONS[r], arrive: (s) => { s.mv!.push(sum(r)); s.folded.push(r); } });
        }
      },
    },
    {
      id: "stored",
      label: "Stored results",
      caption: "The aggregate rows are precomputed and stored, ready to be read directly.",
      run: ({ step }) => { step(1000, (s) => { s.stored = true; s.folded = []; s.focus = ["mv"]; s.nods = ["mv"]; }); },
    },
  ],
});
