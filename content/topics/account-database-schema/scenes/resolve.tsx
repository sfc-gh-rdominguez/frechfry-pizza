import { FolderOpen } from "lucide-react";
import { Checklist, Node, Query } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// Name resolution: omitted parts of db.schema.object are filled in from the
// session. DDL and DML use the current database and schema; queries resolve
// unqualified names through SEARCH_PATH (default $current, $public).

type Hit = "none" | "pub" | "raw";
type S = Base & { schema: string; sql: string; resolved: string; hit: Hit; miss: boolean; count: number };

export default defineScene<S>({
  id: "ads-resolve",
  title: "Name resolution",
  seed: 302,
  grid: { cols: 12, rows: 6.6 },
  init: () => ({ schema: "PUBLIC", sql: "", resolved: "", hit: "none", miss: false, count: 0 }),
  actors: {
    pub: {
      role: "source",
      at: [0, 0.3, 2.6, 2.6],
      view: (s) => <Node icon={FolderOpen} title="PUBLIC" sub="ORDERS · CUSTOMERS" status={s.hit === "pub" ? { label: "match", tone: "green" } : undefined} />,
    },
    raw: {
      role: "source",
      at: [0, 3.6, 2.6, 2.6],
      view: (s) => (
        <Node icon={FolderOpen} title="RAW" sub="ORDERS"
              status={s.hit === "raw" ? { label: "match", tone: "green" } : s.miss ? { label: "not here", tone: "red" } : undefined} />
      ),
    },
    session: {
      role: "flow",
      at: [3.5, 0.9, 4.0, 4.6],
      view: (s) => (
        <Checklist title="Session" sub="SALES_DB is current" t="sky" items={[
          { id: "db", label: "database: SALES_DB", mark: "·" },
          { id: "schema", label: `schema: ${s.schema}`, mark: "·" },
          { id: "path", label: "search path: $current, $public", mark: "·" },
        ]} />
      ),
    },
    query: {
      role: "consumer",
      at: [8.3, 0.9, 3.7, 4.6],
      when: (s) => s.sql !== "",
      view: (s) => <Query title="Statement" sql={s.sql} count={s.count} unit="rows" note={s.resolved ? { label: `→ ${s.resolved.replace("SALES_DB.", "")}`, tone: "green" } : undefined} />,
    },
  },
  wires: [
    { from: "pub", to: "session" },
    { from: "raw", to: "session" },
    { from: "session", to: "query", when: (s) => s.sql !== "" },
  ],
  beats: [
    {
      id: "full",
      label: "Fully qualified",
      caption: "A fully qualified name names the database, schema and object, so nothing needs to be filled in.",
      run: ({ step, send }) => {
        step(400, (s) => { s.sql = "SELECT * FROM SALES_DB.RAW.ORDERS"; s.focus = ["query", "session", "raw"]; });
        send("query", "session", "SALES_DB.RAW.ORDERS", { request: true, ms: 700 });
        send("raw", "session", "rows", { ms: 600, arrive: (s) => { s.hit = "raw"; } });
        step(500, (s) => { s.resolved = "SALES_DB.RAW.ORDERS"; s.count = 3; s.nods = ["query"]; });
      },
    },
    {
      id: "partial",
      label: "Schema.object",
      caption: "When the database is omitted, the current database, SALES_DB, is added.",
      run: ({ step, send }) => {
        step(400, (s) => { s.sql = "SELECT * FROM RAW.ORDERS"; s.resolved = ""; s.hit = "none"; s.count = 0; s.focus = ["query", "session", "raw"]; });
        send("query", "session", "RAW.ORDERS", { request: true, ms: 700 });
        send("raw", "session", "rows", { ms: 600, arrive: (s) => { s.hit = "raw"; } });
        step(500, (s) => { s.resolved = "SALES_DB.RAW.ORDERS"; s.count = 3; s.nods = ["query"]; });
      },
    },
    {
      id: "unqualified",
      label: "Current schema",
      caption: "After USE SCHEMA RAW, an unqualified name in a DML statement resolves to SALES_DB.RAW.",
      run: ({ step, send }) => {
        step(600, (s) => { s.schema = "RAW"; s.sql = "INSERT INTO orders …"; s.resolved = ""; s.hit = "none"; s.count = 0; s.focus = ["session"]; s.nods = ["session"]; });
        send("query", "session", "orders", { request: true, ms: 700 });
        send("session", "raw", "insert", { request: true, ms: 600, arrive: (s) => { s.hit = "raw"; } });
        step(500, (s) => { s.resolved = "SALES_DB.RAW.ORDERS"; s.count = 1; s.focus = ["session", "raw", "query"]; s.nods = ["query"]; });
      },
    },
    {
      id: "search",
      label: "Search path",
      caption: "A query for CUSTOMERS finds nothing in the current schema, RAW, and resolves in PUBLIC.",
      run: ({ step, send }) => {
        step(400, (s) => { s.sql = "SELECT * FROM customers"; s.resolved = ""; s.hit = "none"; s.count = 0; s.focus = ["query", "session"]; });
        send("query", "session", "customers", { request: true, ms: 700 });
        send("session", "raw", "$current", { request: true, ms: 600, arrive: (s) => { s.miss = true; s.shakes = ["raw"]; s.focus = ["session", "raw"]; } });
        send("session", "pub", "$public", { request: true, ms: 600, arrive: (s) => { s.hit = "pub"; s.focus = ["session", "pub", "query"]; } });
        send("pub", "session", "rows", { ms: 600 });
        step(600, (s) => { s.resolved = "SALES_DB.PUBLIC.CUSTOMERS"; s.count = 2; s.nods = ["query"]; });
        step(400, (s) => { s.focus = []; });
      },
    },
  ],
});
