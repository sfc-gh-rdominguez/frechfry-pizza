import { Table2, Upload, User } from "lucide-react";
import { Checklist, Node } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";
import { item } from "./sim";

// Future grants give new objects of a type an initial set of privileges.
// When the same object type has future grants at both the database and the
// schema level, the schema-level grants win and the database-level ones are
// ignored for that schema.

type S = Base & { schemaRule: boolean; table: "" | "T1" | "T2"; viewer: boolean; loader: boolean; extra: boolean };

export default defineScene<S>({
  id: "og-future",
  title: "Future grants",
  seed: 703,
  grid: { cols: 12, rows: 6 },
  init: () => ({ schemaRule: false, table: "", viewer: false, loader: false, extra: false }),
  actors: {
    rules: {
      role: "source",
      at: [0, 0.8, 4.4, 4.2],
      view: (s) => (
        <Checklist
          title="Future grants"
          sub="on future tables"
          t="mauve"
          items={[
            item("db", "IN DATABASE SALES_DB: SELECT → REPORT_VIEWER", s.schemaRule ? "no" : "ok"),
            item("sch", "IN SCHEMA SALES_DB.RAW: INSERT → LOADER", s.schemaRule ? "ok" : "pending"),
          ]}
        />
      ),
    },
    table: {
      role: "flow",
      at: [5.2, 1.6, 3.2, 2.6],
      when: (s) => s.table !== "",
      view: (s) => <Node icon={Table2} title={s.table === "T1" ? "RETURNS" : "REFUNDS"} sub="new table in RAW" badges={s.extra ? [{ label: "+ later grants", tone: "blue" }] : undefined} />,
    },
    viewer: {
      role: "consumer",
      at: [9.2, 0.2, 2.8, 2.6],
      view: (s) => <Node icon={User} title="Viewer" sub="role REPORT_VIEWER" status={s.viewer ? { label: "SELECT", tone: "green" } : undefined} />,
    },
    loader: {
      role: "consumer",
      at: [9.2, 3.2, 2.8, 2.6],
      view: (s) => <Node icon={Upload} title="Loader" sub="role LOADER" status={s.loader ? { label: "INSERT", tone: "green" } : undefined} />,
    },
  },
  wires: [
    { from: "rules", to: "table", when: (s) => s.table !== "" },
    { from: "table", to: "viewer", when: (s) => s.table !== "" },
    { from: "table", to: "loader", when: (s) => s.table !== "" },
  ],
  beats: [
    {
      id: "database",
      label: "Database level",
      caption: "A new table in RAW receives SELECT for REPORT_VIEWER from the database-level future grant.",
      run: ({ step, send }) => {
        step(500, (s) => { s.table = "T1"; s.focus = ["rules", "table"]; s.nods = ["table"]; });
        send("table", "viewer", "SELECT", { ms: 700, tone: "green", arrive: (s) => { s.viewer = true; s.focus = ["rules", "table", "viewer"]; } });
      },
    },
    {
      id: "schema",
      label: "Schema wins",
      caption: "Once RAW has its own future grant on tables, the next new table gets only INSERT for LOADER.",
      run: ({ step, send }) => {
        step(500, (s) => { s.schemaRule = true; s.table = ""; s.viewer = false; s.focus = ["rules"]; s.nods = ["rules"]; });
        step(500, (s) => { s.table = "T2"; s.focus = ["rules", "table"]; });
        send("table", "loader", "INSERT", { ms: 700, tone: "green", arrive: (s) => { s.loader = true; s.focus = ["rules", "table", "loader"]; } });
      },
    },
    {
      id: "initial",
      label: "Initial set",
      caption: "Future grants set only the initial privileges; grants on the table can change afterwards.",
      run: ({ step }) => {
        step(700, (s) => { s.extra = true; s.focus = ["table"]; s.nods = ["table"]; });
        step(500, (s) => { s.focus = []; });
      },
    },
  ],
});
