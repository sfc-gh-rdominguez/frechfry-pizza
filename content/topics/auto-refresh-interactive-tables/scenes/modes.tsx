import { Users, Warehouse } from "lucide-react";
import { Node, Table, type TableRow } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// Two interactive tables built from the same source. The static one is a
// snapshot that only changes when it is rebuilt; the one with TARGET_LAG is
// kept up to date by a standard warehouse.

type Row = { id: string; region: string; amount: string };
type S = Base & { src: Row[]; stat?: Row[]; auto?: Row[]; refreshing: boolean };

const SEED: Row[] = [
  { id: "o1", region: "EMEA", amount: "120" },
  { id: "o2", region: "AMER", amount: "75" },
  { id: "o3", region: "APAC", amount: "210" },
  { id: "o4", region: "AMER", amount: "48" },
];
const NEW: Row[] = [
  { id: "o5", region: "EMEA", amount: "99" },
  { id: "o6", region: "APAC", amount: "130" },
];

const rows = (rs: Row[], fresh: Row[] = [], keep = 3): TableRow[] =>
  rs.slice(-keep).map((r) => ({ id: r.id, cells: [r.id, r.region, r.amount], t: fresh.some((f) => f.id === r.id) ? "green" : undefined }));

const behind = (s: S, t?: Row[]) => (t ? s.src.length - t.length : 0);

export default defineScene<S>({
  id: "ar-modes",
  title: "A static and an auto-refresh interactive table",
  seed: 41,
  grid: { cols: 12, rows: 6.6 },
  init: () => ({ src: [...SEED], refreshing: false }),
  actors: {
    src: {
      role: "source",
      at: [0, 0.6, 2.8, 5.4],
      view: (s) => <Table title="ORDERS" sub="standard table (source)" columns={["id", "region", "amount"]} rows={rows(s.src, NEW, 6)} footer={`${s.src.length} rows`} />,
    },
    refresh: {
      role: "flow",
      at: [3.3, 3.9, 2.5, 2.0],
      when: (s) => !!s.auto,
      view: (s) => <Node icon={Warehouse} title="REFRESH_WH" sub="standard warehouse" t={s.refreshing ? "green" : undefined}
                         status={s.refreshing ? { label: "refreshing", tone: "green" } : { label: "idle", tone: "overlay" }} />,
    },
    stat: {
      role: "flow",
      at: [6.3, 0, 3.4, 3.1],
      when: (s) => !!s.stat,
      view: (s) => (
        <Table title="ORDERS_STATIC" sub="no TARGET_LAG" columns={["id", "region", "amount"]} rows={rows(s.stat!)}
               badges={[{ label: "Interactive" }, behind(s, s.stat) ? { label: `${behind(s, s.stat)} rows behind`, tone: "yellow" } : { label: "matches source", tone: "green" }]} />
      ),
    },
    auto: {
      role: "flow",
      at: [6.3, 3.5, 3.4, 3.1],
      when: (s) => !!s.auto,
      view: (s) => (
        <Table title="ORDERS_AUTO" sub="TARGET_LAG = '1 minute'" columns={["id", "region", "amount"]} rows={rows(s.auto!)}
               badges={[{ label: "Interactive" }, behind(s, s.auto) ? { label: `${behind(s, s.auto)} rows behind`, tone: "yellow" } : { label: "matches source", tone: "green" }]} />
      ),
    },
    app: { role: "consumer", at: [10.2, 2.2, 1.8, 2.2], view: () => <Node icon={Users} title="Queries" sub="read either table" /> },
  },
  wires: [
    { from: "src", to: "stat", label: "CTAS" },
    { from: "src", to: "refresh", when: (s) => !!s.auto },
    { from: "refresh", to: "auto", when: (s) => !!s.auto },
    { from: "stat", to: "app", when: (s) => !!s.stat },
    { from: "auto", to: "app", when: (s) => !!s.auto },
  ],
  beats: [
    {
      id: "static",
      label: "Static table",
      caption: "A CREATE INTERACTIVE TABLE … AS SELECT without TARGET_LAG copies the four source rows once.",
      run: ({ send }) => {
        send("src", "stat", "AS SELECT", { ms: 900, arrive: (s) => { s.stat = [...s.src]; s.focus = ["src", "stat"]; s.nods = ["stat"]; } });
      },
    },
    {
      id: "auto",
      label: "Auto-refresh table",
      caption: "Adding TARGET_LAG and WAREHOUSE creates a table that a standard warehouse refreshes from the source.",
      run: ({ step, send }) => {
        step(700, (s) => { s.auto = []; s.focus = ["src", "refresh", "auto"]; });
        send("src", "refresh", "initial refresh", { ms: 800, arrive: (s) => { s.refreshing = true; } });
        send("refresh", "auto", "4 rows", { ms: 800, tone: "green", arrive: (s) => { s.auto = [...s.src]; s.refreshing = false; s.nods = ["auto"]; } });
      },
    },
    {
      id: "change",
      label: "The source changes",
      caption: "New source rows reach the auto-refresh table at its next refresh, while the static table stays two rows behind.",
      run: ({ step, send }) => {
        step(900, (s) => { s.src.push(...NEW); s.focus = ["src", "stat", "auto"]; s.nods = ["src"]; });
        send("src", "refresh", "changes", { ms: 800, arrive: (s) => { s.refreshing = true; } });
        send("refresh", "auto", "+2 rows", { ms: 800, tone: "green", arrive: (s) => { s.auto = [...s.src]; s.refreshing = false; s.shakes = ["stat"]; } });
      },
    },
    {
      id: "rebuild",
      label: "Rebuilding the static table",
      caption: "The static table catches up only when it is rebuilt with CREATE OR REPLACE or INSERT OVERWRITE.",
      run: ({ step, send }) => {
        step(500, (s) => { s.focus = ["src", "stat"]; });
        send("src", "stat", "INSERT OVERWRITE", { ms: 1000, tone: "peach", arrive: (s) => { s.stat = [...s.src]; s.nods = ["stat"]; } });
        step(700, (s) => { s.focus = []; });
      },
    },
  ],
});
