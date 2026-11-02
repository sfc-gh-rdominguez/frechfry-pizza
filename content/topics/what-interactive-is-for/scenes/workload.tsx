import { Bell, Code2, LayoutDashboard, Zap } from "lucide-react";
import { Node, Partitions, Query } from "@/components/actors";
import { defineScene, type Base, type Tone } from "@/lib/engine/scene";
import type { CellState } from "@/components/actors";

// The workload shape: many small, selective requests arriving at once, each
// touching a few micro-partitions. A broad scan touches nearly all of them.

type Q = { title: string; sql: string; rows: number; note: { label: string; tone: Tone } };
type S = Base & { cells: CellState[]; inflight: number; served: number; q?: Q; broad: boolean };

const N = 32;
const idle = (): CellState[] => Array.from({ length: N }, () => "idle");
const CLIENTS = ["dash", "api", "alerts"] as const;

export default defineScene<S>({
  id: "wi-workload",
  title: "Selective, concurrent, low-latency queries",
  seed: 11,
  grid: { cols: 12, rows: 7.2 },
  init: () => ({ cells: idle(), inflight: 0, served: 0, broad: false }),
  actors: {
    dash: { role: "consumer", at: [9.4, 0.1, 2.6, 2.2], view: () => <Node icon={LayoutDashboard} title="Dashboards" sub="per-user views" /> },
    api: { role: "consumer", at: [9.4, 2.5, 2.6, 2.2], view: () => <Node icon={Code2} title="Data API" sub="repeated query shapes" /> },
    alerts: { role: "consumer", at: [9.4, 4.9, 2.6, 2.2], view: () => <Node icon={Bell} title="Alerting, agents" sub="bursty load" /> },
    iwh: {
      role: "flow",
      at: [5.0, 0.2, 3.2, 3.4],
      view: (s) => (
        <Node icon={Zap} title="Interactive warehouse" sub={`${s.served} queries answered`} t={s.broad ? "peach" : "blue"}
              status={s.inflight ? { label: `${s.inflight} in flight`, tone: "yellow" } : { label: "ready", tone: "green" }}
              meter={{ value: s.broad ? 0.95 : Math.min(1, s.inflight / 8), label: "busy", tone: s.broad ? "red" : "teal" }} />
      ),
    },
    table: {
      role: "source",
      at: [0, 0.1, 4.6, 3.4],
      view: (s) => (
        <Partitions title="EVENTS" sub="micro-partitions" cols={8} legend={["match", "pruned", "scanned"]}
                    cells={s.cells.map((state, i) => ({ id: `p${i}`, state }))} />
      ),
    },
    result: {
      role: "consumer",
      at: [5.0, 4.0, 3.8, 3.0],
      when: (s) => !!s.q,
      view: (s) => <Query title={s.q!.title} sql={s.q!.sql} count={s.q!.rows} note={s.q!.note} cost={s.broad ? 0.95 : 0.1} />,
    },
  },
  wires: [
    ...CLIENTS.map((c) => ({ from: "iwh", to: c })),
    { from: "table", to: "iwh" },
  ],
  beats: [
    {
      id: "many",
      label: "Many requests",
      caption: "Three kinds of clients send small requests to the same warehouse at the same time.",
      run: ({ sendAll, step }) => {
        step(400, (s) => { s.focus = ["dash", "api", "alerts", "iwh"]; });
        for (let round = 0; round < 2; round++) {
          sendAll(CLIENTS.map((c, i) => ({ from: c, to: "iwh", label: ["user 42", "GET /orders", "check"][i], tone: "blue" as const, request: true })), {
            ms: 700, arrive: (s) => { s.inflight += 3; },
          });
        }
        step(600, (s) => { s.nods = ["iwh"]; });
      },
    },
    {
      id: "selective",
      label: "Selective reads",
      caption: "Each request filters on a few values, so it reads only a few micro-partitions and the rest are pruned.",
      run: ({ send, step }) => {
        step(400, (s) => { s.focus = ["iwh", "table", "result"]; });
        send("iwh", "table", "WHERE user_id = 42", { ms: 700, tone: "teal", request: true });
        step(500, (s) => { s.cells = s.cells.map(() => "pruned"); });
        step(700, (s) => {
          s.cells = s.cells.map((_, i) => (i === 9 || i === 10 ? "match" : "pruned"));
          s.q = { title: "User 42, last hour", sql: "WHERE user_id = 42 AND ts > … LIMIT 20", rows: 20, note: { label: "2 of 32 read", tone: "green" } };
          s.nods = ["result"];
        });
      },
    },
    {
      id: "throughput",
      label: "High throughput",
      caption: "Because each request does little work, the warehouse answers many of them in quick succession.",
      run: ({ step }) => {
        step(300, (s) => { s.focus = ["iwh", "table", "result"]; });
        const hits = [[3], [17, 18], [26], [5, 6], [30]];
        for (const h of hits) {
          step(420, (s) => {
            s.cells = s.cells.map((_, i) => (h.includes(i) ? "match" : "pruned"));
            s.inflight = Math.max(0, s.inflight - 1);
            s.served += 1;
          });
        }
        step(500, (s) => { s.inflight = 0; s.served += 1; s.cells = idle(); s.nods = ["iwh"]; });
      },
    },
    {
      id: "broad",
      label: "A broad scan",
      caption: "A report over a year of data reads almost every micro-partition and holds resources far longer.",
      run: ({ send, step }) => {
        step(400, (s) => { s.focus = ["alerts", "iwh", "table", "result"]; s.q = undefined; });
        send("alerts", "iwh", "SELECT * … 365 days", { ms: 800, tone: "peach", request: true, arrive: (s) => { s.broad = true; s.inflight = 1; } });
        for (let k = 0; k < 4; k++) step(380, (s) => { s.cells = s.cells.map((c, i) => (i < (k + 1) * 8 ? "scanned" : c)); });
        step(700, (s) => {
          s.q = { title: "Annual report", sql: "SELECT * … event_time >= 365 days ago", rows: 412000, note: { label: "32 of 32 read", tone: "red" } };
          s.shakes = ["iwh"];
        });
      },
    },
  ],
});
