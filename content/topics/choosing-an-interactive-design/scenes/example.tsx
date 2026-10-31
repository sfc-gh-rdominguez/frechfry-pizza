import { Activity, Database, Radio, Zap } from "lucide-react";
import { Node, Table } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// A synthetic multi-tenant activity feed, taken through each decision.
// The pipeline on the left lights up as the design record on the right
// fills in.

type Row = { id: string; cells: string[] };
type S = Base & { rows: Row[]; lit: string[] };

const ROWS: Row[] = [
  { id: "table", cells: ["Table type", "CDC interactive table"] },
  { id: "ingest", cells: ["Ingestion", "Kafka → Snowpipe Streaming"] },
  { id: "reads", cells: ["Read option", "LATEST_DEDUP for the feed"] },
  { id: "wh", cells: ["Warehouse", "XS · fallback · MIN 2 / MAX 6"] },
];

export default defineScene<S>({
  id: "cd-example",
  title: "A worked example",
  seed: 25,
  grid: { cols: 12, rows: 6 },
  init: () => ({ rows: [], lit: [] }),
  actors: {
    need: {
      at: [0, 0.2, 5.2, 1.6],
      view: () => <Node icon={Activity} title="Activity feed" sub="per tenant · recent first · updates by event_id" t="yellow"
                        badges={[{ label: "seconds fresh", tone: "yellow" }, { label: "consistent latency", tone: "yellow" }]} />,
    },
    kafka: { at: [0, 2.4, 2.2, 1.7], view: (s) => <Node icon={Radio} title="Kafka" sub="events" t={s.lit.includes("ingest") ? "mauve" : "overlay"} /> },
    tbl: {
      at: [3.0, 2.4, 2.2, 1.7],
      view: (s) => <Node icon={Database} title="ACTIVITY" sub="PK + VERSION BY" t={s.lit.includes("table") ? "teal" : "overlay"}
                         badges={s.lit.includes("table") ? [{ label: "CDC preview", tone: "mauve" }] : []} />,
    },
    iwh: {
      at: [3.0, 4.5, 2.2, 1.4],
      view: (s) => <Node icon={Zap} title="FEED_IWH" t={s.lit.includes("wh") ? "green" : "overlay"} status={s.lit.includes("reads") ? { label: "LATEST_DEDUP", tone: "green" } : undefined} />,
    },
    record: {
      at: [6.0, 0.2, 6.0, 5.7],
      view: (s) => <Table title="Design record" sub="choices for this workload" columns={["Decision", "Choice"]} rows={s.rows.map((r) => ({ ...r, t: "green" as const }))}
                          empty="No decisions yet" footer={<><b className="mono">{s.rows.length}/4</b> decided</>} />,
    },
  },
  wires: [
    { from: "kafka", to: "tbl", when: (s) => s.lit.includes("ingest") },
    { from: "tbl", to: "iwh", when: (s) => s.lit.includes("wh") },
  ],
  beats: [
    {
      id: "table",
      label: "Table type",
      caption: "Updates keyed by event and streamed delivery lead to a CDC-enabled interactive table.",
      run: ({ step }) => { step(900, (s) => { s.rows = [ROWS[0]]; s.lit = ["table"]; s.focus = ["need", "tbl", "record"]; s.nods = ["tbl"]; }); },
    },
    {
      id: "ingest",
      label: "Ingestion",
      caption: "Because CDC tables accept only streamed data, events arrive through Snowpipe Streaming.",
      run: ({ step, send }) => {
        step(400, (s) => { s.rows = ROWS.slice(0, 2); s.lit = [...s.lit, "ingest"]; s.focus = ["kafka", "tbl", "record"]; });
        send("kafka", "tbl", "evt", { ms: 900, tone: "mauve", arrive: (s) => { s.nods = ["tbl"]; } });
      },
    },
    {
      id: "wh",
      label: "Warehouse",
      caption: "An XS interactive warehouse with a fallback and cluster bounds serves the table.",
      run: ({ step }) => { step(900, (s) => { s.rows = [...ROWS.slice(0, 2), ROWS[3]]; s.lit = [...s.lit, "wh"]; s.focus = ["tbl", "iwh", "record"]; s.nods = ["iwh"]; }); },
    },
    {
      id: "reads",
      label: "Read option",
      caption: "The feed query sets LATEST_DEDUP so tenants see their newest events.",
      run: ({ step, send }) => {
        step(400, (s) => { s.rows = [...ROWS.slice(0, 3), ROWS[3]]; s.lit = [...s.lit, "reads"]; s.focus = ["tbl", "iwh", "record"]; });
        send("iwh", "tbl", "LATEST_DEDUP", { ms: 900, tone: "green", arrive: (s) => { s.nods = ["iwh"]; } });
      },
    },
  ],
});
