import { Partitions, Query, type CellState } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// 24 micro-partitions. Unclustered, every partition's sale_date range spans
// the filter, so none can be pruned. Clustered by sale_date, each partition
// covers a narrow date range and the filter prunes all but the last few.

type S = Base & { clustered: boolean; phase: "idle" | "scan" | "done"; query: "range" | "recent" };

const N = 24;
const DAYS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function hits(s: S, i: number) {
  if (!s.clustered) return true; // every partition holds some late-October rows
  return s.query === "range" ? i >= N - 3 : i === N - 1;
}

function cells(s: S) {
  return Array.from({ length: N }, (_, i) => {
    const label = s.clustered ? DAYS[Math.floor(i / 2)] : "mix";
    let state: CellState = "idle";
    if (s.phase !== "idle") state = hits(s, i) ? (s.phase === "done" ? "match" : "scanned") : "pruned";
    return { id: `p${i}`, state, label };
  });
}

const scanned = (s: S) => cells(s).filter((c) => c.state === "match" || c.state === "scanned").length;

export default defineScene<S>({
  id: "pf-layout",
  title: "Clustering and pruning",
  seed: 92,
  grid: { cols: 12, rows: 6 },
  init: () => ({ clustered: false, phase: "idle", query: "range" }),
  actors: {
    table: {
      role: "source",
      at: [0, 0.2, 6.8, 5.6],
      view: (s) => <Partitions title="product_sales" sub={s.clustered ? "CLUSTER BY (sale_date)" : "no clustering key"} cols={6} cells={cells(s)}
                               badges={s.clustered ? [{ label: "clustered", tone: "green" }] : [{ label: "unclustered", tone: "yellow" }]}
                               legend={["scanned", "match", "pruned"]} footer={s.phase === "idle" ? "24 micro-partitions" : `${scanned(s)} of ${N} read`} />,
    },
    q: {
      role: "consumer",
      at: [7.4, 1.0, 4.6, 3.4],
      view: (s) => <Query title={s.query === "range" ? "Date filter" : "Most recent rows"}
                          sql={s.query === "range" ? "SELECT … FROM product_sales\nWHERE sale_date > '2025-10-24'" : "SELECT … FROM product_sales\nORDER BY sale_date DESC\nLIMIT 50"}
                          count={s.phase === "idle" ? 0 : scanned(s)} unit="partitions" cost={s.phase === "idle" ? 0 : scanned(s) / N}
                          note={s.phase === "done" ? (s.clustered ? { label: "pruned", tone: "green" } : { label: "full scan", tone: "red" }) : undefined} />,
    },
  },
  wires: [{ from: "table", to: "q" }],
  beats: [
    {
      id: "unclustered",
      label: "Unclustered",
      caption: "Without clustering, rows for any date are spread across every partition, so the filter reads all 24.",
      run: ({ step, send }) => {
        send("q", "table", "filter", { request: true, arrive: (s) => { s.phase = "scan"; } });
        step(900, (s) => { s.phase = "done"; s.shakes = ["q"]; });
      },
    },
    {
      id: "cluster",
      label: "Cluster by date",
      caption: "Clustering by sale_date gives each partition a narrow, ordered date range.",
      run: ({ step }) => {
        step(500, (s) => { s.phase = "idle"; s.focus = ["table"]; });
        step(1000, (s) => { s.clustered = true; s.nods = ["table"]; });
      },
    },
    {
      id: "pruned",
      label: "Pruning",
      caption: "The same filter now skips every partition whose date range falls before the cutoff.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = []; });
        send("q", "table", "filter", { request: true, arrive: (s) => { s.phase = "scan"; } });
        step(900, (s) => { s.phase = "done"; s.nods = ["q"]; });
      },
    },
    {
      id: "recent",
      label: "ORDER BY + LIMIT",
      caption: "A most-recent-rows query reads one partition because the clustering key matches the ORDER BY column.",
      run: ({ step, send }) => {
        step(400, (s) => { s.query = "recent"; s.phase = "idle"; });
        send("q", "table", "top 50", { request: true, arrive: (s) => { s.phase = "scan"; } });
        step(900, (s) => { s.phase = "done"; s.nods = ["q"]; });
      },
    },
  ],
});
