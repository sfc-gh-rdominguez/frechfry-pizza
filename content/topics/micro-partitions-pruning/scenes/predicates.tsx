import { User, Zap } from "lucide-react";
import { Callout, Node, Partitions, type CellState } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// The same March filter written two ways. With a literal value the optimizer
// prunes; with a subquery it does not, even though the subquery returns a
// constant. Counts are synthetic.

type Mode = "literal" | "subquery";
type S = Base & { mode: Mode; scanned: boolean; answers: number; compare: boolean };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
const N = 18;
const month = (i: number) => MONTHS[Math.floor(i / 3)];
const SQL: Record<Mode, string> = {
  literal: "SELECT SUM(amount) FROM orders WHERE order_month = 'Mar';",
  subquery: "SELECT SUM(amount) FROM orders WHERE order_month = (SELECT month FROM report_month);",
};

const cells = (s: S) => Array.from({ length: N }, (_, i) => ({
  id: `c${i}`,
  label: month(i),
  state: (!s.scanned ? "idle" : s.mode === "subquery" ? "scanned" : month(i) === "Mar" ? "match" : "pruned") as CellState,
}));

export default defineScene<S>({
  id: "mp-predicates",
  title: "Predicates that can't prune",
  seed: 303,
  grid: { cols: 12, rows: 6.6 },
  init: () => ({ mode: "literal", scanned: false, answers: 0, compare: false }),
  actors: {
    table: {
      role: "source",
      at: [0, 0, 4.8, 4.0],
      view: (s) => (
        <Partitions title="ORDERS" cols={6} cells={cells(s)}
                    sub={!s.scanned ? "18 micro-partitions" : s.mode === "subquery" ? "18 of 18 scanned" : "3 of 18 scanned"}
                    legend={s.scanned ? (s.mode === "subquery" ? ["scanned"] : ["match", "pruned"]) : undefined} />
      ),
    },
    wh: { role: "flow", at: [5.4, 0.6, 3.4, 2.8], view: () => <Node icon={Zap} title="QUERY_WH" sub="virtual warehouse" /> },
    user: {
      role: "consumer",
      at: [9.6, 0.6, 2.4, 2.8],
      view: (s) => <Node icon={User} title="Analyst" sub="March revenue" status={s.answers ? { label: s.compare ? "same total" : "answered", tone: "green" } : undefined} />,
    },
    sql: {
      role: "aside",
      at: [0, 4.6, 12, 1.8],
      view: (s) => (
        <Callout title={s.compare ? "Same result, different work" : s.mode === "literal" ? "Filter on a constant" : "Filter on a subquery"} t={s.mode === "subquery" ? "yellow" : "overlay"}>
          <code>{SQL[s.mode]}</code>
        </Callout>
      ),
    },
  },
  wires: [{ from: "table", to: "wh" }, { from: "wh", to: "user" }],
  beats: [
    {
      id: "constant",
      label: "Constant",
      caption: "Filtering on the literal 'Mar' lets the optimizer prune to three micro-partitions.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["user", "wh", "sql"]; });
        send("user", "wh", "SELECT", { request: true, ms: 650 });
        step(700, (s) => { s.scanned = true; s.focus = ["table", "sql"]; });
        send("wh", "user", "result", { ms: 600, tone: "green", arrive: (s) => { s.answers = 1; } });
      },
    },
    {
      id: "subquery",
      label: "Subquery",
      caption: "When the month comes from a subquery, no micro-partitions are pruned, even though the subquery returns a single value.",
      run: ({ step, send }) => {
        step(500, (s) => { s.mode = "subquery"; s.scanned = false; s.focus = ["sql", "user", "wh"]; });
        send("user", "wh", "SELECT", { request: true, ms: 650 });
        step(800, (s) => { s.scanned = true; s.focus = ["table", "sql"]; s.shakes = ["table"]; });
        send("wh", "user", "result", { ms: 600, tone: "green", arrive: (s) => { s.answers = 2; } });
      },
    },
    {
      id: "compare",
      label: "Compare",
      caption: "Both queries return the same total; the second scanned every micro-partition to find it.",
      run: ({ step }) => {
        step(900, (s) => { s.compare = true; s.focus = []; s.nods = ["user"]; });
      },
    },
  ],
});
