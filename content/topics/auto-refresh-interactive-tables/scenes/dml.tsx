import { Ban, Code, Users, Warehouse } from "lucide-react";
import { Callout, Node, Table, type TableRow } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// Where to apply changes. UPDATE and DELETE work on the source table and
// flow through the next refresh. The same statements against the
// interactive table are rejected: INSERT OVERWRITE is the only DML allowed.

type Row = { id: string; status: string; changed?: boolean; gone?: boolean };
type S = Base & { src: Row[]; it: Row[]; refreshing: boolean; rejected: boolean; workflow: boolean };

const ROWS: Row[] = [
  { id: "o1", status: "open" },
  { id: "o2", status: "open" },
  { id: "o3", status: "open" },
  { id: "o4", status: "shipped" },
];

const view = (rs: Row[]): TableRow[] =>
  rs.map((r) => ({ id: r.id, cells: [r.id, r.status], t: r.gone ? "red" : r.changed ? "blue" : undefined, ghost: r.gone, note: r.gone ? "deleted" : r.changed ? "updated" : undefined }));

export default defineScene<S>({
  id: "ar-dml",
  title: "Applying DML to the source table",
  seed: 43,
  grid: { cols: 12, rows: 6 },
  init: () => ({ src: ROWS.map((r) => ({ ...r })), it: ROWS.map((r) => ({ ...r })), refreshing: false, rejected: false, workflow: false }),
  actors: {
    job: { role: "source", at: [0, 1.6, 2.2, 2.0], view: (s) => <Node icon={Code} title="ETL job" sub="UPDATE / DELETE" t={s.workflow ? "green" : undefined} /> },
    src: { role: "source", at: [2.8, 0, 2.9, 3.4], view: (s) => <Table title="ORDERS" sub="standard table (source)" columns={["id", "status"]} rows={view(s.src)} /> },
    maint: {
      role: "flow",
      at: [3.3, 4.1, 2.4, 1.8],
      view: (s) => <Node icon={Warehouse} title="REFRESH_WH" sub="standard" t={s.refreshing ? "green" : undefined} status={s.refreshing ? { label: "refreshing", tone: "green" } : undefined} />,
    },
    it: {
      role: "flow",
      at: [6.3, 0, 2.9, 3.4],
      view: (s) => <Table title="ORDERS_IT" sub="TARGET_LAG = '1 minute'" badges={[{ label: "Interactive" }]} columns={["id", "status"]} rows={view(s.it)} t={s.rejected ? "red" : undefined} />,
    },
    reject: {
      role: "aside",
      at: [6.3, 3.9, 5.7, 2.0],
      when: (s) => s.rejected,
      view: () => <Callout icon={Ban} title="UPDATE is not supported" t="red">INSERT OVERWRITE is the only DML allowed on an interactive table.</Callout>,
    },
    app: { role: "consumer", at: [9.8, 0.6, 2.2, 2.2], view: () => <Node icon={Users} title="Queries" sub="read ORDERS_IT" /> },
  },
  wires: [
    { from: "job", to: "src" },
    { from: "job", to: "it", dashed: true, when: (s) => s.rejected },
    { from: "src", to: "maint" },
    { from: "maint", to: "it" },
    { from: "it", to: "app" },
  ],
  beats: [
    {
      id: "source-dml",
      label: "DML on the source",
      caption: "The job updates one source row and deletes another; the interactive table still shows the old values.",
      run: ({ step, send }) => {
        step(400, (s) => { s.focus = ["job", "src"]; });
        send("job", "src", "UPDATE o2", { ms: 800, arrive: (s) => { s.src[1] = { id: "o2", status: "shipped", changed: true }; s.nods = ["src"]; } });
        send("job", "src", "DELETE o3", { ms: 800, tone: "red", arrive: (s) => { s.src[2].gone = true; } });
        step(700, (s) => { s.src = s.src.filter((r) => !r.gone); s.focus = ["job", "src", "it"]; });
      },
    },
    {
      id: "refresh",
      label: "The next refresh",
      caption: "The next refresh carries both changes to the interactive table.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["src", "maint", "it"]; });
        send("src", "maint", "changes", { ms: 700, arrive: (s) => { s.refreshing = true; } });
        send("maint", "it", "refresh", { ms: 800, tone: "green", arrive: (s) => { s.it[1] = { id: "o2", status: "shipped", changed: true }; s.it[2].gone = true; s.refreshing = false; } });
        step(800, (s) => { s.it = s.it.filter((r) => !r.gone); s.nods = ["it"]; });
      },
    },
    {
      id: "direct",
      label: "DML on the target",
      caption: "An UPDATE issued directly against the interactive table is rejected.",
      run: ({ step, send }) => {
        step(400, (s) => { s.rejected = true; s.focus = ["job", "it", "reject"]; s.src.forEach((r) => (r.changed = false)); s.it.forEach((r) => (r.changed = false)); });
        send("job", "it", "UPDATE o1", { ms: 900, tone: "red", arrive: (s) => { s.shakes = ["it"]; } });
        step(800, () => {});
      },
    },
    {
      id: "workflow",
      label: "Recommended workflow",
      caption: "Changes are applied to the source table and reach the interactive table through auto-refresh.",
      run: ({ step, send }) => {
        step(400, (s) => { s.rejected = false; s.workflow = true; s.focus = ["job", "src", "maint", "it"]; });
        send("job", "src", "UPDATE o1", { ms: 700, arrive: (s) => { s.src[0] = { id: "o1", status: "shipped", changed: true }; } });
        send("src", "maint", "changes", { ms: 600, arrive: (s) => { s.refreshing = true; } });
        send("maint", "it", "refresh", { ms: 700, tone: "green", arrive: (s) => { s.it[0] = { id: "o1", status: "shipped", changed: true }; s.refreshing = false; s.nods = ["it"]; } });
      },
    },
  ],
});
