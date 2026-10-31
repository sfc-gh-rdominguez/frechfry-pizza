import { Terminal, Zap } from "lucide-react";
import { Node, Table } from "@/components/actors";
import { defineScene, type Base, type BeatCtx, type Tone } from "@/lib/engine/scene";

// Statements an interactive warehouse refuses, and the attachment limit.

type Row = { id: string; cells: string[]; t?: Tone };
type S = Base & { rows: Row[]; attached: number };

type Op = { id: string; sql: string; ok: boolean; why: string; attach?: number };
const GROUPS: Record<string, Op[]> = {
  procs: [
    { id: "call", sql: "CALL refresh_stats()", ok: false, why: "stored procedures not supported" },
    { id: "pipe", sql: "SHOW TABLES ->> SELECT …", ok: false, why: "pipe operator uses procedures" },
  ],
  attach: [
    { id: "a99", sql: "ADD TABLES (t099, t100)", ok: true, why: "100 attached", attach: 100 },
    { id: "a101", sql: "ADD TABLES (t101)", ok: false, why: "limit is 100; contact Support" },
  ],
  unattached: [
    { id: "q", sql: "SELECT … FROM t101 WHERE …", ok: true, why: "allowed, not pre-warmed" },
  ],
};

function run(group: string) {
  return ({ send, step }: BeatCtx<S>) => {
    step(300, (s) => { s.focus = ["client", "iwh", "log"]; s.rows = []; });
    for (const op of GROUPS[group]) {
      send("client", "iwh", op.sql.split(/[ (]/)[0], {
        ms: 600, tone: op.ok ? "green" : "red", request: true,
        arrive: (s) => {
          s.rows = [...s.rows, { id: op.id, cells: [op.sql, op.ok ? "accepted" : "rejected", op.why], t: op.ok ? "green" : "red" }];
          if (op.attach) s.attached = op.attach;
          if (op.ok) s.nods = ["iwh"]; else s.shakes = ["iwh"];
        },
      });
    }
  };
}

export default defineScene<S>({
  id: "iw-limits",
  title: "Limitations of interactive warehouses",
  seed: 34,
  grid: { cols: 12, rows: 6 },
  init: () => ({ rows: [], attached: 98 }),
  actors: {
    client: { role: "consumer", at: [9.2, 0.3, 2.8, 2.0], view: () => <Node icon={Terminal} title="Session" sub="USE WAREHOUSE interactive_demo" /> },
    iwh: {
      role: "flow",
      at: [3.0, 0.3, 4.0, 2.0],
      view: (s) => <Node icon={Zap} title="interactive_demo" sub="short-running queries" t="blue"
                         meter={{ value: s.attached / 100, label: `${s.attached} / 100 tables attached`, tone: s.attached >= 100 ? "yellow" : "teal" }} />,
    },
    log: { role: "aside", at: [0, 2.9, 12, 3.0], view: (s) => <Table title="Statements" columns={["Statement", "Result", "Reason"]} rows={s.rows} empty="No statements yet" /> },
  },
  wires: [{ from: "iwh", to: "client" }],
  beats: [
    { id: "procs", label: "Procedures", caption: "CALL and the ->> pipe operator are rejected on an interactive warehouse.", run: run("procs") },
    { id: "attach", label: "Attachment limit", caption: "Up to 100 tables can be attached for proactive warming; the next one is refused.", run: run("attach") },
    { id: "unattached", label: "Unattached tables", caption: "A table that is not attached can still be queried, without proactive warming.", run: run("unattached") },
  ],
});
