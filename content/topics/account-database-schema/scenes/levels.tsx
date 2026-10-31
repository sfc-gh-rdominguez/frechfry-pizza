import { FolderOpen, User, Zap } from "lucide-react";
import { Callout, Node } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// Schema-level objects (tables, views, stages, ...) live inside a schema and
// have three-part names. Account-level objects (warehouses, users, roles,
// databases, ...) are not inside any database. A query uses both.

type S = Base & { running: boolean; done: boolean };

export default defineScene<S>({
  id: "ads-levels",
  title: "Account-level and schema-level objects",
  seed: 303,
  grid: { cols: 12, rows: 6.6 },
  init: () => ({ running: false, done: false }),
  actors: {
    schema: {
      role: "source",
      at: [0, 0.1, 3.2, 3.5],
      view: () => <Node icon={FolderOpen} title="SALES_DB.PUBLIC" sub="schema" badges={[{ label: "ORDERS" }, { label: "ORDERS_EU" }, { label: "LOAD_STG" }]} />,
    },
    wh: {
      role: "flow",
      at: [4.4, 0.4, 2.6, 2.6],
      view: (s) => <Node icon={Zap} title="REPORT_WH" sub="warehouse" status={s.running ? { label: "running", tone: "blue" } : undefined} t="peach" />,
    },
    user: {
      role: "consumer",
      at: [9.2, 0.3, 2.8, 3.2],
      view: (s) => <Node icon={User} title="Analyst" sub="user · role ANALYST" status={s.done ? { label: "result", tone: "green" } : undefined} t="peach" />,
    },
    schemaNote: {
      role: "aside",
      at: [0, 3.8, 5.8, 2.6],
      view: () => <Callout title="Schema-level" t="sky">Tables, views, stages, file formats, sequences, functions, procedures, streams and tasks. Named database.schema.object.</Callout>,
    },
    accountNote: {
      role: "aside",
      at: [6.2, 3.8, 5.8, 2.6],
      view: () => <Callout title="Account-level" t="peach">Warehouses, users, roles, databases, resource monitors and integrations. Named by their own identifier.</Callout>,
    },
  },
  wires: [
    { from: "schema", to: "wh" },
    { from: "wh", to: "user" },
  ],
  beats: [
    {
      id: "schema",
      label: "Schema-level",
      caption: "Tables, views and stages sit inside a schema, so their full names include the database and schema.",
      run: ({ step }) => { step(800, (s) => { s.focus = ["schema", "schemaNote"]; s.nods = ["schema"]; }); },
    },
    {
      id: "account",
      label: "Account-level",
      caption: "Warehouses, users and roles belong to the account itself rather than to any database or schema.",
      run: ({ step }) => { step(800, (s) => { s.focus = ["wh", "user", "accountNote"]; s.nods = ["wh", "user"]; }); },
    },
    {
      id: "together",
      label: "In one query",
      caption: "A user's query runs on an account-level warehouse and reads a schema-level table.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["user", "wh", "schema"]; });
        send("user", "wh", "SELECT … FROM orders", { request: true, ms: 700, arrive: (s) => { s.running = true; } });
        send("wh", "schema", "read ORDERS", { request: true, ms: 600 });
        send("schema", "wh", "rows", { ms: 600 });
        send("wh", "user", "result", { ms: 600, arrive: (s) => { s.done = true; s.nods = ["user"]; } });
        step(500, (s) => { s.focus = []; });
      },
    },
  ],
});
