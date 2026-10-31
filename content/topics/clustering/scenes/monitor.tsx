import { Settings, UserCog } from "lucide-react";
import { Callout, Node, Partitions, type CellState } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// SYSTEM$CLUSTERING_INFORMATION and SYSTEM$CLUSTERING_DEPTH read the
// clustering metadata of a table for a set of columns. Field values shown are
// illustrative.

type S = Base & { call: "none" | "info" | "other" | "depth"; read: boolean };

const N = 18;
const cells = (s: S) => Array.from({ length: N }, (_, i) => ({ id: `c${i}`, state: (s.read ? "scanned" : "idle") as CellState }));

const OUT: Record<S["call"], { sql: string; lines: string[] }> = {
  none: { sql: "", lines: [] },
  info: { sql: "SELECT SYSTEM$CLUSTERING_INFORMATION('events');", lines: ['"cluster_by_keys": "LINEAR(event_date)"', '"total_partition_count": 18', '"average_overlaps": 1.2', '"average_depth": 1.6'] },
  other: { sql: "SELECT SYSTEM$CLUSTERING_INFORMATION('events', '(region)');", lines: ['"cluster_by_keys": "LINEAR(region)"', '"average_overlaps": 16.5', '"average_depth": 17.0'] },
  depth: { sql: "SELECT SYSTEM$CLUSTERING_DEPTH('events', '(event_date)');", lines: ["1.6"] },
};

export default defineScene<S>({
  id: "cl-monitor",
  title: "Measuring clustering",
  seed: 404,
  grid: { cols: 12, rows: 6.8 },
  init: () => ({ call: "none", read: false }),
  actors: {
    table: { role: "source", at: [0, 0, 4.4, 4.0], view: (s) => <Partitions title="EVENTS" sub="clustering metadata" cols={6} cells={cells(s)} /> },
    fn: {
      role: "flow",
      at: [4.8, 0.6, 4.0, 2.8],
      view: (s) => <Node icon={Settings} title="System function" sub={s.call === "depth" ? "CLUSTERING_DEPTH" : "CLUSTERING_INFORMATION"} t={s.call !== "none" ? "sky" : undefined} />,
    },
    eng: { role: "consumer", at: [9.2, 0.6, 2.8, 2.8], view: () => <Node icon={UserCog} title="Engineer" sub="checks the table" /> },
    out: {
      role: "aside",
      at: [0, 4.6, 12, 2.0],
      when: (s) => s.call !== "none",
      view: (s) => (
        <Callout title={OUT[s.call].sql} t={s.call === "other" ? "yellow" : "overlay"}>
          {OUT[s.call].lines.map((l) => <code key={l} style={{ marginRight: 12 }}>{l}</code>)}
        </Callout>
      ),
    },
  },
  wires: [{ from: "table", to: "fn" }, { from: "fn", to: "eng" }],
  beats: [
    {
      id: "info",
      label: "Clustering information",
      caption: "For a table with a clustering key, the function needs only the table name and reports on that key.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["eng", "fn"]; });
        send("eng", "fn", "call", { request: true, ms: 550, arrive: (s) => { s.call = "info"; } });
        step(500, (s) => { s.read = true; s.focus = ["table", "fn"]; });
        send("fn", "eng", "JSON", { ms: 600, tone: "sky", arrive: (s) => { s.focus = ["out", "eng"]; s.nods = ["eng"]; } });
      },
    },
    {
      id: "other",
      label: "Other columns",
      caption: "Passing other columns reports how well the table is clustered on them, which helps when considering a key.",
      run: ({ step, send }) => {
        step(300, (s) => { s.read = false; s.focus = ["eng", "fn"]; });
        send("eng", "fn", "call", { request: true, ms: 550, arrive: (s) => { s.call = "other"; s.read = true; } });
        send("fn", "eng", "JSON", { ms: 600, tone: "sky", arrive: (s) => { s.focus = ["out"]; s.shakes = ["out"]; } });
      },
    },
    {
      id: "depth",
      label: "Depth only",
      caption: "SYSTEM$CLUSTERING_DEPTH returns just the average depth for the given columns.",
      run: ({ step, send }) => {
        step(300, (s) => { s.read = false; s.focus = ["eng", "fn"]; });
        send("eng", "fn", "call", { request: true, ms: 550, arrive: (s) => { s.call = "depth"; s.read = true; } });
        send("fn", "eng", "1.6", { ms: 600, tone: "sky", arrive: (s) => { s.focus = []; s.nods = ["eng"]; } });
      },
    },
  ],
});
