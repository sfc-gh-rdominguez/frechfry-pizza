import { User, Zap } from "lucide-react";
import { Callout, Node, Partitions, type CellState } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// Pruning happens in two steps: first whole micro-partitions whose metadata
// excludes the filter, then columns the query doesn't reference inside the
// micro-partitions that remain. Counts are synthetic.

type S = Base & { asked: boolean; pruned: boolean; cols: boolean; answered: boolean; ratio: boolean };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
const N = 18;
const month = (i: number) => MONTHS[Math.floor(i / 3)];
const COLUMNS = ["order_id", "order_month", "region", "customer", "amount"];
const USED = new Set(["order_month", "amount"]);

const cells = (s: S) => Array.from({ length: N }, (_, i) => ({
  id: `c${i}`,
  label: month(i),
  state: (s.pruned ? (month(i) === "Mar" ? "match" : "pruned") : "idle") as CellState,
}));

export default defineScene<S>({
  id: "mp-pruning",
  title: "Partition pruning, then column pruning",
  seed: 302,
  grid: { cols: 12, rows: 6.6 },
  init: () => ({ asked: false, pruned: false, cols: false, answered: false, ratio: false }),
  actors: {
    table: {
      role: "source",
      at: [0, 0, 4.8, 4.0],
      view: (s) => <Partitions title="ORDERS" sub={s.pruned ? "3 of 18 micro-partitions kept" : "18 micro-partitions"} cols={6} cells={cells(s)}
                               legend={s.pruned ? ["match", "pruned"] : undefined} />,
    },
    wh: {
      role: "flow",
      at: [5.4, 0.6, 3.4, 2.8],
      view: (s) => (
        <Node icon={Zap} title="QUERY_WH" sub="virtual warehouse" t={s.asked ? "blue" : undefined}
              badges={s.cols ? [{ label: "reads 2 of 5 columns", tone: "teal" }] : undefined} />
      ),
    },
    user: {
      role: "consumer",
      at: [9.6, 0.6, 2.4, 2.8],
      view: (s) => <Node icon={User} title="Analyst" sub="March revenue" status={s.answered ? { label: "answered", tone: "green" } : undefined} />,
    },
    columns: {
      role: "aside",
      at: [0, 4.6, 12, 1.8],
      view: (s) => (
        <Callout title={s.ratio ? "Scanned data close to selected data: efficient pruning" : "Columns in the remaining micro-partitions"} t={s.ratio ? "green" : "overlay"}>
          {COLUMNS.map((c) => {
            const read = !s.cols || USED.has(c);
            return <span key={c} className={`state tone-${s.cols ? (read ? "teal" : "overlay") : "overlay"}`} style={{ marginRight: 8, opacity: read ? 1 : 0.45 }}><code>{c}</code>{s.cols ? (read ? " read" : " skipped") : ""}</span>;
          })}
        </Callout>
      ),
    },
  },
  wires: [{ from: "table", to: "wh" }, { from: "wh", to: "user" }],
  beats: [
    {
      id: "ask",
      label: "Ask",
      caption: "The analyst asks for the sum of amount for March.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["user", "wh"]; });
        send("user", "wh", "SELECT … 'Mar'", { request: true, ms: 700, arrive: (s) => { s.asked = true; } });
      },
    },
    {
      id: "partitions",
      label: "Prune partitions",
      caption: "Micro-partitions whose order_month range excludes March are pruned, leaving three.",
      run: ({ step }) => {
        step(1000, (s) => { s.pruned = true; s.focus = ["table"]; s.nods = ["table"]; });
      },
    },
    {
      id: "columns",
      label: "Prune columns",
      caption: "Within those three, only the two referenced columns are scanned.",
      run: ({ step, send }) => {
        step(600, (s) => { s.cols = true; s.focus = ["table", "columns", "wh"]; });
        send("table", "wh", "2 columns × 3", { ms: 800, arrive: (s) => { s.nods = ["wh"]; } });
      },
    },
    {
      id: "answer",
      label: "Answer",
      caption: "The warehouse returns the March total.",
      run: ({ step, send }) => {
        step(200, (s) => { s.focus = ["wh", "user"]; });
        send("wh", "user", "result", { ms: 650, tone: "green", arrive: (s) => { s.answered = true; s.nods = ["user"]; } });
      },
    },
    {
      id: "ratio",
      label: "Ratio",
      caption: "The data scanned is close to the data the query selects, which is what efficient pruning looks like.",
      run: ({ step }) => {
        step(900, (s) => { s.ratio = true; s.focus = ["table", "columns"]; });
        step(400, (s) => { s.focus = []; });
      },
    },
  ],
});
