import { Partitions, Query, type CellState } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// The same table read four ways. Columns across, row groups down: a narrow
// projection touches few columns; a targeted filter touches few row groups.

type Mode = "narrow" | "star" | "targeted" | "broad";
type S = Base & { mode: Mode; shown: number };

const COLS = ["col1", "col2", "col4", "col_x", "c5", "c6", "c7", "time"];
const ROWS = 6;

const PLAN: Record<Mode, { cols: number[]; rows: number[]; sql: string; title: string; good: boolean }> = {
  narrow: { cols: [0, 2, 3], rows: [0, 1, 2, 3, 4, 5], title: "Narrow projection", good: true, sql: "SELECT col1, col4, AVG(col_x)\nFROM my_table GROUP BY col1, col4" },
  star: { cols: [0, 1, 2, 3, 4, 5, 6, 7], rows: [0, 1, 2, 3, 4, 5], title: "Full projection", good: false, sql: "SELECT * FROM my_table" },
  targeted: { cols: [0, 1, 3, 7], rows: [5], title: "Targeted filter", good: true, sql: "SELECT col1, col2 FROM my_table\nWHERE col_x IN (1,4,7,8)\n  AND event_time >= DATEADD(hour, -1, …)" },
  broad: { cols: [0, 1, 7], rows: [0, 1, 2, 3, 4, 5], title: "Broad time range", good: false, sql: "SELECT col1, col2 FROM my_table\nWHERE event_time >= DATEADD(day, -365, …)" },
};

function cells(s: S) {
  const p = PLAN[s.mode];
  const out: { id: string; state: CellState; label?: string }[] = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS.length; c++) {
    const on = p.cols.includes(c) && p.rows.includes(r) && s.shown > 0;
    out.push({ id: `${r}-${c}`, state: on ? (p.good ? "match" : "scanned") : "idle", label: r === 0 ? COLS[c] : undefined });
  }
  return out;
}

const read = (s: S) => { const p = PLAN[s.mode]; return p.cols.length * p.rows.length; };

const beat = (mode: Mode, label: string, caption: string) => ({
  id: mode, label, caption,
  run: ({ step }: { step: (ms: number, f: (s: S) => void) => void }) => {
    step(500, (s) => { s.mode = mode; s.shown = 0; s.focus = ["q"]; });
    step(900, (s) => { s.shown = 1; s.focus = []; if (PLAN[mode].good) s.nods = ["q"]; else s.shakes = ["q"]; });
  },
});

export default defineScene<S>({
  id: "pf-queries",
  title: "How much of a table a query reads",
  seed: 91,
  grid: { cols: 12, rows: 6 },
  init: () => ({ mode: "narrow", shown: 0 }),
  actors: {
    table: {
      role: "source",
      at: [0, 0.2, 6.6, 5.6],
      view: (s) => <Partitions title="my_table" sub="columns × row groups" cols={COLS.length} cells={cells(s)} legend={["match", "scanned", "idle"]}
                               footer={s.shown ? `${read(s)} of ${COLS.length * ROWS} blocks read` : "…"} />,
    },
    q: {
      role: "consumer",
      at: [7.2, 0.8, 4.8, 3.6],
      view: (s) => <Query title={PLAN[s.mode].title} sql={PLAN[s.mode].sql} count={s.shown ? read(s) : 0} unit="blocks"
                          cost={s.shown ? read(s) / (COLS.length * ROWS) : 0}
                          note={s.shown ? (PLAN[s.mode].good ? { label: "selective", tone: "green" } : { label: "limited benefit", tone: "red" }) : undefined} />,
    },
  },
  wires: [{ from: "table", to: "q" }],
  beats: [
    beat("narrow", "Few columns", "A query that projects three columns reads only those columns."),
    beat("star", "SELECT *", "SELECT * reads every column, which can exceed the cache and displace other queries' data."),
    beat("targeted", "Targeted filter", "An IN list and a one-hour time window limit the read to a small slice of rows."),
    beat("broad", "Broad range", "A one-year time window can read nearly every row of a large table."),
  ],
});
