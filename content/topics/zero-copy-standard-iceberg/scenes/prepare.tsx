import { Checklist, ChecklistItem, Partitions, type CellState } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// Getting each table type ready. Clustering a standard table on the filter
// column lets the same query skip most partitions; Iceberg tables should use
// TARGET_FILE_SIZE = AUTO; interactive tables take CLUSTER BY at creation.

type S = Base & { cells: CellState[]; items: ChecklistItem[]; clustered: boolean };

const N = 24;
// Before clustering, matching dates are scattered; afterwards they sit together.
const SCATTER = [1, 5, 9, 14, 18, 22];
const TOGETHER = [18, 19, 20, 21, 22, 23];

const scan = (hits: number[], clustered: boolean): CellState[] =>
  Array.from({ length: N }, (_, i) => (hits.includes(i) ? "match" : clustered ? "pruned" : "scanned"));

export default defineScene<S>({
  id: "zc-prepare",
  title: "Preparing each table type",
  seed: 64,
  grid: { cols: 12, rows: 6.2 },
  init: () => ({ cells: Array.from({ length: N }, () => "idle" as CellState), items: [], clustered: false }),
  layout: "aside-only",
  actors: {
    parts: {
      role: "flow",
      at: [0, 0, 6.4, 6.1],
      view: (s) => {
        const read = s.cells.filter((c) => c === "scanned" || c === "match").length;
        return (
          <Partitions title="ORDERS (standard)" sub={s.clustered ? "CLUSTER BY (sale_date)" : "no clustering key"} cols={6}
                      legend={["scanned", "pruned", "match"]} cells={s.cells.map((c, i) => ({ id: `c${i}`, state: c }))}
                      footer={read ? `WHERE sale_date > … reads ${read} of ${N} partitions` : "WHERE sale_date > …"} />
        );
      },
    },
    list: { role: "aside", at: [7.0, 0, 5.0, 6.0], view: (s) => <Checklist title="Settings by table type" sub="for interactive warehouse queries" items={s.items} /> },
  },
  wires: [],
  beats: [
    {
      id: "unclustered",
      label: "Unclustered table",
      caption: "Without a clustering key, matching rows are spread out and the query reads every partition.",
      run: ({ step }) => { step(900, (s) => { s.cells = scan(SCATTER, false); s.focus = ["parts"]; }); },
    },
    {
      id: "cluster",
      label: "Clustering the table",
      caption: "After ALTER TABLE … CLUSTER BY on the filter column, the query skips most partitions.",
      run: ({ step }) => {
        step(500, (s) => { s.cells = s.cells.map(() => "idle"); s.clustered = true; });
        step(900, (s) => {
          s.cells = scan(TOGETHER, true);
          s.items.push({ id: "std", mark: "Standard", label: "ALTER TABLE … CLUSTER BY (filter columns)", tone: "green" });
          s.focus = ["parts", "list"]; s.nods = ["parts"];
        });
      },
    },
    {
      id: "iceberg",
      label: "Iceberg tables",
      caption: "Iceberg tables queried through an interactive warehouse should set TARGET_FILE_SIZE to AUTO.",
      run: ({ step }) => {
        step(900, (s) => { s.items.push({ id: "ice", mark: "Iceberg", label: "TARGET_FILE_SIZE = AUTO", tone: "yellow" }); s.focus = ["list"]; s.nods = ["list"]; });
      },
    },
    {
      id: "interactive",
      label: "Interactive tables",
      caption: "Interactive tables require CLUSTER BY when they are created.",
      run: ({ step }) => {
        step(900, (s) => { s.items.push({ id: "it", mark: "Interactive", label: "CLUSTER BY required in CREATE", tone: "blue" }); s.nods = ["list"]; });
      },
    },
    {
      id: "attach",
      label: "Attaching",
      caption: "Up to 100 tables can be attached to one interactive warehouse for proactive cache warming.",
      run: ({ step }) => {
        step(900, (s) => { s.items.push({ id: "all", mark: "All", label: "ADD TABLES for proactive warming (≤ 100)", tone: "teal" }); s.focus = []; });
      },
    },
  ],
});
