import { Building2, Database, FolderOpen, Info } from "lucide-react";
import { Node, Query } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// The object hierarchy: an account contains databases, a database contains
// schemas, a schema contains objects such as tables. A new database gets
// PUBLIC and INFORMATION_SCHEMA automatically. Names are synthetic.

type S = Base & { level: number; read: boolean };

export default defineScene<S>({
  id: "ads-hierarchy",
  title: "The object hierarchy",
  seed: 301,
  grid: { cols: 12, rows: 7 },
  init: () => ({ level: 0, read: false }),
  actors: {
    account: { role: "source", at: [0, 2.2, 2.3, 2.6], view: () => <Node icon={Building2} title="Account" sub="top-level container" /> },
    db: { role: "flow", at: [2.8, 2.2, 2.3, 2.6], when: (s) => s.level >= 1, view: () => <Node icon={Database} title="SALES_DB" sub="database" /> },
    pub: { role: "flow", at: [5.4, 0, 2.4, 2.2], when: (s) => s.level >= 1, view: () => <Node icon={FolderOpen} title="PUBLIC" sub="default schema" /> },
    info: { role: "flow", at: [5.5, 2.4, 2.4, 2.2], when: (s) => s.level >= 1, view: () => <Node icon={Info} title="Info schema" sub="metadata views" /> },
    raw: { role: "flow", at: [5.6, 4.8, 2.4, 2.2], when: (s) => s.level >= 2, view: () => <Node icon={FolderOpen} title="RAW" sub="created schema" /> },
    orders: {
      role: "flow",
      at: [8.4, 0.3, 2.3, 2.4],
      when: (s) => s.level >= 3,
      view: (s) => <Node icon={Database} title="ORDERS" sub="table in RAW" status={s.read ? { label: "read", tone: "blue" } : undefined} />,
    },
    query: {
      role: "consumer",
      at: [8.6, 4.4, 3.4, 2.6],
      when: (s) => s.level >= 3,
      view: (s) => <Query title="Fully qualified" sql="SELECT * FROM SALES_DB.RAW.ORDERS" count={s.read ? 3 : 0} unit="rows" />,
    },
  },
  wires: [
    { from: "account", to: "db", when: (s) => s.level >= 1 },
    { from: "db", to: "pub", when: (s) => s.level >= 1 },
    { from: "db", to: "info", when: (s) => s.level >= 1 },
    { from: "db", to: "raw", when: (s) => s.level >= 2 },
    { from: "raw", to: "orders", when: (s) => s.level >= 3 },
    { from: "orders", to: "query", when: (s) => s.level >= 3 },
  ],
  beats: [
    {
      id: "account",
      label: "Account",
      caption: "The account is the top-level container for the databases and other objects described here.",
      run: ({ step }) => { step(700, (s) => { s.focus = ["account"]; s.nods = ["account"]; }); },
    },
    {
      id: "database",
      label: "Database",
      caption: "Creating SALES_DB also creates its PUBLIC and INFORMATION_SCHEMA schemas.",
      run: ({ step }) => {
        step(600, (s) => { s.level = 1; s.focus = ["account", "db"]; });
        step(800, (s) => { s.focus = ["db", "pub", "info"]; s.nods = ["pub", "info"]; });
      },
    },
    {
      id: "schema",
      label: "Schema",
      caption: "A second schema, RAW, is created inside SALES_DB.",
      run: ({ step }) => { step(800, (s) => { s.level = 2; s.focus = ["db", "raw"]; s.nods = ["raw"]; }); },
    },
    {
      id: "object",
      label: "Object",
      caption: "The table ORDERS lives in RAW, and its fully qualified name is SALES_DB.RAW.ORDERS.",
      run: ({ step, send }) => {
        step(500, (s) => { s.level = 3; s.focus = ["raw", "orders", "query"]; });
        send("query", "orders", "SELECT", { request: true, ms: 600 });
        send("orders", "query", "rows", { ms: 700, arrive: (s) => { s.read = true; s.nods = ["query"]; } });
        step(500, (s) => { s.focus = []; });
      },
    },
  ],
});
