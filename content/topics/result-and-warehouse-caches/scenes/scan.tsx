import { Archive, Table2 } from "lucide-react";
import { Callout, Node, Query } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// RESULT_SCAN returns a previous result as if it were a table, so a new query
// can filter or reorder it. Here: the output of SHOW TABLES, filtered to the
// empty tables.

type S = Base & { shown: boolean; scanned: boolean; ordered: boolean; scoped: boolean };

const SQL_SHOW = "SHOW TABLES;";
const SQL_SCAN = `SELECT "name", "rows"
FROM TABLE(RESULT_SCAN(LAST_QUERY_ID()))
WHERE "rows" = 0`;

export default defineScene<S>({
  id: "rc-scan",
  title: "Post-processing with RESULT_SCAN",
  seed: 403,
  grid: { cols: 12, rows: 6.2 },
  init: () => ({ shown: false, scanned: false, ordered: false, scoped: false }),
  actors: {
    prev: {
      role: "source",
      at: [0, 0.5, 2.8, 2.6],
      view: (s) => <Node icon={Archive} title="SHOW result" sub={s.shown ? "persisted, 24 hours" : "not run yet"} badges={s.shown ? [{ label: "6 tables" }] : undefined} />,
    },
    fn: {
      role: "flow",
      at: [3.4, 0.5, 2.8, 2.6],
      view: (s) => <Node icon={Table2} title="RESULT_SCAN" sub="result as a table" t={s.scanned ? "blue" : undefined} />,
    },
    query: {
      role: "consumer",
      at: [6.8, 0, 5.2, 3.6],
      view: (s) => s.scanned
        ? <Query title="Empty tables" sql={s.ordered ? `${SQL_SCAN}\nORDER BY "name"` : SQL_SCAN} count={2} unit="rows" note={s.ordered ? { label: "ordered", tone: "green" } : undefined} />
        : <Query title="Analyst" sql={SQL_SHOW} count={s.shown ? 6 : 0} unit="rows" />,
    },
    note: {
      role: "aside",
      at: [0, 4.2, 12, 1.8],
      when: (s) => s.scoped,
      view: () => <Callout title="Scoped to the user, within 24 hours" t="yellow">Only the user who ran the original query can scan its result, from any of their sessions. The 24-hour period isn't adjustable.</Callout>,
    },
  },
  wires: [{ from: "prev", to: "fn" }, { from: "fn", to: "query" }],
  beats: [
    {
      id: "show",
      label: "SHOW TABLES",
      caption: "SHOW TABLES returns six rows, and that result is persisted like any other.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["prev", "query"]; });
        send("query", "prev", "SHOW TABLES", { request: true, ms: 700 });
        step(600, (s) => { s.shown = true; s.nods = ["prev"]; });
      },
    },
    {
      id: "scan",
      label: "Scan the result",
      caption: "A new query reads the previous result through RESULT_SCAN and keeps the two empty tables.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["prev", "fn", "query"]; });
        send("query", "fn", "RESULT_SCAN", { request: true, ms: 600 });
        send("prev", "fn", "6 rows", { ms: 600 });
        send("fn", "query", "2 rows", { ms: 550, tone: "green", arrive: (s) => { s.scanned = true; s.nods = ["query"]; } });
      },
    },
    {
      id: "order",
      label: "Row order",
      caption: "RESULT_SCAN does not guarantee the original row order, so the query adds ORDER BY.",
      run: ({ step }) => {
        step(800, (s) => { s.ordered = true; s.focus = ["query"]; s.nods = ["query"]; });
      },
    },
    {
      id: "scope",
      label: "Who can scan",
      caption: "Only the user who ran the original query can scan its result, within 24 hours of running it.",
      run: ({ step }) => {
        step(900, (s) => { s.scoped = true; s.focus = ["prev", "note"]; });
        step(400, (s) => { s.focus = []; });
      },
    },
  ],
});
