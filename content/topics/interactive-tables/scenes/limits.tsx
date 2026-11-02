import { Layers, Terminal } from "lucide-react";
import { Node, Table } from "@/components/actors";
import { defineScene, type Base, type BeatCtx, type Tone } from "@/lib/engine/scene";

// An interactive table accepts a narrower set of operations than a standard
// table. Each beat sends a few statements at it and records the outcome.

type Row = { id: string; cells: string[]; t?: Tone };
type S = Base & { rows: Row[]; mode: "static" | "auto" };

const OK: Tone = "green";
const NO: Tone = "red";

type Op = { id: string; sql: string; ok: boolean; why: string };
const GROUPS: Record<string, Op[]> = {
  dml: [
    { id: "upd", sql: "UPDATE … SET", ok: false, why: "DML not supported" },
    { id: "del", sql: "DELETE FROM …", ok: false, why: "DML not supported" },
    { id: "ins", sql: "INSERT OVERWRITE …", ok: true, why: "only DML allowed" },
  ],
  alter: [
    { id: "add", sql: "ALTER … ADD COLUMN", ok: false, why: "properties fixed" },
    { id: "ren", sql: "ALTER … RENAME TO", ok: true, why: "allowed" },
    { id: "pol", sql: "ADD ROW ACCESS POLICY", ok: true, why: "allowed" },
  ],
  downstream: [
    { id: "str", sql: "CREATE STREAM ON …", ok: false, why: "streams not supported" },
    { id: "dt", sql: "DYNAMIC TABLE … FROM", ok: false, why: "not a base table" },
    { id: "mv", sql: "MATERIALIZED VIEW", ok: false, why: "needs INTERACTIVE" },
    { id: "imv", sql: "INTERACTIVE MAT. VIEW", ok: true, why: "single table, no joins" },
  ],
};

function run(group: keyof typeof GROUPS) {
  return ({ send, step }: BeatCtx<S>) => {
    step(300, (s) => { s.focus = ["client", "table", "log"]; s.rows = []; });
    for (const op of GROUPS[group]) {
      send("client", "table", op.sql.split(" ")[0], {
        ms: 550, tone: op.ok ? "green" : "red", request: true,
        arrive: (s) => {
          s.rows = [...s.rows, { id: op.id, cells: [op.sql, op.ok ? "accepted" : "rejected", op.why], t: op.ok ? OK : NO }];
          if (op.ok) s.nods = ["table"]; else s.shakes = ["table"];
        },
      });
    }
  };
}

export default defineScene<S>({
  id: "it-limits",
  title: "What an interactive table accepts",
  seed: 23,
  grid: { cols: 12, rows: 7.4 },
  init: () => ({ rows: [], mode: "static" }),
  actors: {
    client: { role: "consumer", at: [9.4, 0.2, 2.6, 2.6], view: () => <Node icon={Terminal} title="Session" sub="standard warehouse" /> },
    table: {
      role: "flow",
      at: [4.2, 0.2, 4.0, 2.6],
      view: (s) => (
        <Node icon={Layers} title="ORDERS" sub="CLUSTER BY (tenant_id)" badges={[{ label: "Interactive" }]}
              status={s.mode === "auto" ? { label: "TARGET_LAG 20 min", tone: "teal" } : { label: "static", tone: "overlay" }} />
      ),
    },
    log: {
      role: "aside",
      at: [0, 3.2, 12, 4.2],
      view: (s) => <Table title="Statements" columns={["Statement", "Result", "Reason"]} rows={s.rows} empty="No statements yet" />,
    },
    src: {
      role: "source",
      at: [0, 0.2, 3.6, 2.6],
      when: (s) => s.mode === "auto",
      view: () => <Node icon={Terminal} title="Source table" sub="DML applied here" t="teal" />,
    },
  },
  wires: [
    { from: "table", to: "client" },
    { from: "src", to: "table", label: "refresh", when: (s) => s.mode === "auto" },
  ],
  beats: [
    { id: "dml", label: "DML", caption: "UPDATE and DELETE are rejected; INSERT OVERWRITE, which replaces the contents, is accepted.", run: run("dml") },
    { id: "alter", label: "ALTER TABLE", caption: "Columns cannot be added or removed, but renaming and attaching policies are allowed.", run: run("alter") },
    { id: "downstream", label: "Building on top", caption: "Streams, dynamic tables and standard materialized views cannot use it as a source; an interactive materialized view can.", run: run("downstream") },
    {
      id: "refresh",
      label: "Auto-refresh",
      caption: "With TARGET_LAG, the table refreshes from a source table that receives the DML instead.",
      run: ({ send, step }) => {
        step(300, (s) => {
          s.focus = ["src", "table", "log"];
          s.rows = [{ id: "tl", cells: ["CREATE INTERACTIVE TABLE … TARGET_LAG = '20 minutes'", "accepted", "needs WAREHOUSE"], t: OK }];
        });
        step(600, (s) => { s.mode = "auto"; });
        send("src", "table", "changes", { ms: 900, tone: "teal", arrive: (s) => { s.nods = ["table"]; } });
        send("src", "table", "changes", { ms: 900, tone: "teal", arrive: (s) => { s.nods = ["table"]; } });
      },
    },
  ],
});
