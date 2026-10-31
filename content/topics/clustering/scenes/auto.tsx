import { Database, RefreshCw, User } from "lucide-react";
import { CostMeter, Node, Partitions, type CellState } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// DML on a clustered table leaves new micro-partitions whose ranges overlap the
// old ones. Automatic Clustering, a serverless service, reclusters in the
// background when the table would benefit, and consumes credits. Counts and
// credits are illustrative.

type S = Base & { phase: "clustered" | "degraded" | "reclustered"; credits: number; suspended: boolean; queried: number };

const N = 12;
const cells = (s: S) => Array.from({ length: N }, (_, i) => {
  const late = i >= 8;
  const state: CellState = s.phase === "degraded" ? (late ? "new" : i % 2 ? "scanned" : "idle") : s.phase === "reclustered" ? (late ? "match" : "idle") : "idle";
  return { id: `c${i}`, state, label: s.phase === "degraded" && late ? "mixed" : undefined };
});

export default defineScene<S>({
  id: "cl-auto",
  title: "Automatic Clustering",
  seed: 403,
  grid: { cols: 12, rows: 6.8 },
  init: () => ({ phase: "clustered", credits: 0, suspended: false, queried: 0 }),
  actors: {
    loads: { role: "source", at: [0, 0.6, 2.4, 2.8], view: (s) => <Node icon={Database} title="Loads" sub="INSERT, MERGE" t={s.phase === "degraded" ? "peach" : undefined} /> },
    table: {
      role: "flow",
      at: [3.0, 0, 4.4, 4.0],
      view: (s) => (
        <Partitions title="EVENTS" cols={6} cells={cells(s)}
                    sub={s.phase === "clustered" ? "clustered by event_date" : s.phase === "degraded" ? "new rows overlap old ranges" : "related rows regrouped"}
                    badges={[{ label: s.suspended ? "reclustering suspended" : "Automatic Clustering on", tone: s.suspended ? "yellow" : "green" }]} />
      ),
    },
    user: {
      role: "consumer",
      at: [9.6, 0.6, 2.4, 2.8],
      view: (s) => <Node icon={User} title="Queries" sub="filter on date" status={s.queried ? { label: s.phase === "degraded" ? "scan more" : "scan less", tone: s.phase === "degraded" ? "yellow" : "green" } : undefined} />,
    },
    service: {
      role: "aside",
      at: [0, 4.6, 5.4, 2.0],
      view: (s) => <Node icon={RefreshCw} title="Automatic Clustering" sub="serverless · no warehouse to choose" t={s.phase === "reclustered" && !s.suspended ? "blue" : undefined} />,
    },
    cost: {
      role: "aside",
      at: [5.9, 4.6, 6.1, 2.0],
      view: (s) => <CostMeter title="Reclustering" used={s.credits} billed={s.credits} note={s.suspended ? { label: "suspended: no reclustering charges", tone: "yellow" } : undefined} />,
    },
  },
  wires: [{ from: "loads", to: "table" }, { from: "table", to: "user" }],
  beats: [
    {
      id: "dml",
      label: "DML",
      caption: "New rows arrive in micro-partitions whose ranges overlap the existing ones, so the table becomes less clustered.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["loads", "table"]; });
        send("loads", "table", "new rows", { ms: 800, tone: "peach", arrive: (s) => { s.phase = "degraded"; s.nods = ["table"]; } });
        send("table", "user", "more to scan", { ms: 600, arrive: (s) => { s.queried = 1; } });
      },
    },
    {
      id: "recluster",
      label: "Recluster",
      caption: "Automatic Clustering regroups related rows into new micro-partitions in the background, without blocking DML.",
      run: ({ step }) => {
        step(400, (s) => { s.focus = ["service", "table"]; });
        step(1000, (s) => { s.phase = "reclustered"; s.credits = 2; s.nods = ["table"]; });
      },
    },
    {
      id: "credits",
      label: "Credits",
      caption: "Reclustering consumes credits, and the micro-partitions it replaces are retained for Time Travel and Fail-safe.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["cost", "table", "user"]; });
        send("table", "user", "fewer partitions", { ms: 650, tone: "green", arrive: (s) => { s.queried = 2; s.nods = ["user"]; } });
      },
    },
    {
      id: "suspend",
      label: "Suspend",
      caption: "ALTER TABLE … SUSPEND RECLUSTER stops reclustering for the table until it is resumed.",
      run: ({ step }) => {
        step(900, (s) => { s.suspended = true; s.focus = ["table", "cost"]; });
        step(400, (s) => { s.focus = []; });
      },
    },
  ],
});
