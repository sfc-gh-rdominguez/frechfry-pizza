import { Partitions, Query, type CellState } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// A point lookup on a UUID column. The table is clustered by date, so the
// UUID's min/max metadata spans every partition and none can be pruned.
// Search optimization adds an index that identifies the one partition.

type S = Base & { so: boolean; phase: "idle" | "scan" | "done"; building: number };

const N = 24;
const HIT = 17;

function cells(s: S) {
  return Array.from({ length: N }, (_, i) => {
    let state: CellState = "idle";
    if (s.phase !== "idle") state = s.so ? (i === HIT ? "match" : "pruned") : i === HIT && s.phase === "done" ? "match" : "scanned";
    if (s.building > 0 && s.phase === "idle") state = i < s.building ? "new" : "idle";
    return { id: `p${i}`, state };
  });
}

const read = (s: S) => (s.so ? 1 : N);

export default defineScene<S>({
  id: "pf-search",
  title: "Search optimization for point lookups",
  seed: 95,
  grid: { cols: 12, rows: 6 },
  init: () => ({ so: false, phase: "idle", building: 0 }),
  actors: {
    table: {
      role: "source",
      at: [0, 0.2, 6.6, 5.6],
      view: (s) => <Partitions title="orders" sub="CLUSTER BY (order_date)" cols={6} cells={cells(s)}
                               badges={s.so ? [{ label: "search optimization", tone: "teal" }] : undefined}
                               legend={["scanned", "pruned", "match"]} footer={s.phase === "done" ? `${read(s)} of ${N} partitions read` : `${N} micro-partitions`} />,
    },
    q: {
      role: "consumer",
      at: [7.2, 1.0, 4.8, 3.4],
      view: (s) => <Query title="Point lookup" sql={"SELECT * FROM orders\nWHERE order_id = '9f3c…'"} count={s.phase === "done" ? 1 : 0} unit="row"
                          cost={s.phase === "done" ? read(s) / N : 0}
                          note={s.phase === "done" ? (s.so ? { label: "1 partition read", tone: "green" } : { label: "all partitions read", tone: "red" }) : undefined} />,
    },
  },
  wires: [{ from: "table", to: "q" }],
  beats: [
    {
      id: "lookup",
      label: "A point lookup",
      caption: "The lookup filters on a single ID and returns one row.",
      run: ({ step }) => { step(900, (s) => { s.focus = ["q"]; s.nods = ["q"]; }); },
    },
    {
      id: "scan",
      label: "Without an index",
      caption: "Because the table is clustered by date, the ID could be in any partition, so every partition is read.",
      run: ({ send, step }) => {
        send("q", "table", "order_id", { request: true, arrive: (s) => { s.phase = "scan"; s.focus = []; } });
        step(900, (s) => { s.phase = "done"; s.shakes = ["q"]; });
      },
    },
    {
      id: "add",
      label: "Add search optimization",
      caption: "Search optimization is added to the table for equality lookups on order_id.",
      run: ({ step }) => {
        step(400, (s) => { s.phase = "idle"; s.focus = ["table"]; });
        for (let b = 6; b <= N; b += 6) step(300, (s) => { s.building = b; });
        step(600, (s) => { s.so = true; s.building = 0; s.nods = ["table"]; });
      },
    },
    {
      id: "pruned",
      label: "One partition",
      caption: "The same lookup now prunes every partition except the one that contains the row.",
      run: ({ send, step }) => {
        step(300, (s) => { s.focus = []; });
        send("q", "table", "order_id", { request: true, arrive: (s) => { s.phase = "scan"; } });
        step(900, (s) => { s.phase = "done"; s.nods = ["q"]; });
      },
    },
  ],
});
