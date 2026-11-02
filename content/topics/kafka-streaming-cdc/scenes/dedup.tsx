import { FileWarning, Server } from "lucide-react";
import { Callout, Node, Query, Table } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";
import { cdcTable, ingest, read, stacks, type CdcTable } from "@/lib/sims/cdc";

// The same audit event arrives from two sources, then changes. A CDC table
// keeps every version; the deferred primary key says which rows are one
// event, and VERSION BY says which one wins. Nobody writes a dedup query.

type S = Base & { table: CdcTable; fullRow: boolean };

const DDL = "PRIMARY KEY (event_id) INITIALLY DEFERRED · VERSION BY updated_at";

export default defineScene<S>({
  id: "dedup",
  title: "Duplicates and versions in a CDC interactive table",
  seed: 4,
  grid: { cols: 12, rows: 7.5 },
  init: () => ({ table: cdcTable(), fullRow: false }),
  actors: {
    a: { role: "source", at: [0, 0.38, 2.1, 2.38], view: () => <Node icon={Server} title="Source A" sub="audit service" /> },
    b: { role: "source", at: [0, 3.75, 2.1, 2.38], view: () => <Node icon={Server} title="Source B" sub="replica feed" /> },
    table: {
      role: "flow",
      at: [3.1, 0.38, 4.6, 6.75],
      view: (s) => (
        <Table title="AUDIT_EVENTS" sub={DDL} badges={[{ label: "Interactive" }, { label: "CDC", tone: "mauve" }]}
               columns={["event_id", "status", "updated_at"]}
               rows={stacks(s.table).flatMap(({ versions }) => {
                 const winner = read(s.table, "LATEST_DEDUP").find((w) => w.key === versions[0].key);
                 return versions.map((v) => {
                   const won = v.seq === winner?.seq;
                   return {
                     id: `${v.key}-${v.seq}`,
                     cells: [v.key, v.label, `v${v.version}`],
                     ghost: !won,
                     note: won ? undefined : v.dup ? "duplicate" : "superseded",
                     t: won ? "green" as const : undefined,
                   };
                 });
               })}
               footer={<><b className="mono">{s.table.versions.length}</b> versions stored · <b className="mono">{read(s.table, "LATEST_DEDUP").length}</b> event</>} />
      ),
    },
    query: {
      role: "consumer",
      at: [8.2, 0.38, 3.8, 2.8],
      view: (s) => {
        const winner = read(s.table, "LATEST_DEDUP")[0];
        return (
          <Query title="Query result" sql="SELECT … DEDUP_OPTION = LATEST_DEDUP" count={read(s.table, "LATEST_DEDUP").length} unit="event"
                 note={winner ? { label: `${winner.label} · v${winner.version}`, tone: "green" } : { label: "nothing yet", tone: "overlay" }} />
        );
      },
    },
    rule: {
      role: "aside",
      at: [8.2, 3.4, 3.8, 4.0],
      when: (s) => s.fullRow,
      view: () => (
        <Callout icon={FileWarning} title="Events must include the full row">
          A new version replaces the entire row. Values are not carried over from earlier versions.
        </Callout>
      ),
    },
  },
  wires: [
    { from: "a", to: "table" },
    { from: "b", to: "table" },
    { from: "table", to: "query" },
  ],
  beats: [
    {
      id: "first",
      label: "First delivery",
      caption: "Source A delivers evt-7 at version 1. The table stores one row.",
      run: ({ send }) => {
        send("a", "table", "evt-7 v1", { arrive: (s) => { ingest(s.table, "evt-7", 1, "opened"); s.focus = ["a", "table", "query"]; s.nods = ["query"]; } });
      },
    },
    {
      id: "duplicate",
      label: "A duplicate",
      caption: "Source B delivers the same event. Both rows are stored, and a LATEST_DEDUP query returns one.",
      run: ({ send }) => {
        send("b", "table", "evt-7 v1", { tone: "peach", arrive: (s) => { ingest(s.table, "evt-7", 1, "opened"); s.focus = ["b", "table", "query"]; s.nods = ["query"]; } });
      },
    },
    {
      id: "update",
      label: "An update",
      caption: "Version 2 arrives. VERSION BY selects it as the current row.",
      run: ({ send }) => {
        send("a", "table", "evt-7 v2", { tone: "green", arrive: (s) => { ingest(s.table, "evt-7", 2, "resolved"); s.focus = ["a", "table", "query"]; s.nods = ["query"]; } });
      },
    },
    {
      id: "full-row",
      label: "Full rows",
      caption: "Each version replaces the whole row, so each event must include every column.",
      run: ({ step }) => { step(900, (s) => { s.fullRow = true; s.focus = ["table", "rule"]; }); },
    },
  ],
});
