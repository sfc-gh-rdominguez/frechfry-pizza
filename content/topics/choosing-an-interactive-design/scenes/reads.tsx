import { BarChart3, Database, FileSearch, LayoutDashboard, Sigma, User } from "lucide-react";
import { Node, Query } from "@/components/actors";
import { defineScene, type Base, type Tone } from "@/lib/engine/scene";

// One CDC interactive table, three consumers, each with its own
// DEDUP_OPTION. Separately, an interactive materialized view on an ordinary
// interactive table serves a repeated rollup.

type C = "feed" | "dash" | "audit" | "mv";
type S = Base & { on: C[]; q?: { title: string; sql: string; count: number; unit: string; note: { label: string; tone: Tone } }; mv: boolean };

export default defineScene<S>({
  id: "cd-reads",
  title: "Read semantics and pre-aggregation",
  seed: 23,
  grid: { cols: 12, rows: 9.1 },
  init: () => ({ on: [], mv: false }),
  actors: {
    feed: { role: "consumer", at: [9.2, 0.1, 2.8, 2.9], view: (s) => <Node icon={User} title="Tenant feed" sub="needs current data" t={s.on.includes("feed") ? "green" : undefined} badges={s.on.includes("feed") ? [{ label: "LATEST_DEDUP", tone: "green" }] : []} /> },
    dash: { role: "consumer", at: [9.2, 3.1, 2.8, 2.9], view: (s) => <Node icon={LayoutDashboard} title="Dashboard" sub="tolerates minutes" t={s.on.includes("dash") ? "blue" : undefined} badges={s.on.includes("dash") ? [{ label: "LAST_DEDUP", tone: "blue" }] : []} /> },
    audit: { role: "consumer", at: [9.2, 6.1, 2.8, 2.9], view: (s) => <Node icon={FileSearch} title="Audit report" sub="every version" t={s.on.includes("audit") ? "peach" : undefined} badges={s.on.includes("audit") ? [{ label: "LATEST_ALL", tone: "peach" }] : []} /> },
    table: { role: "source", at: [0, 1.0, 3.2, 3.0], view: () => <Node icon={Database} title="ACTIVITY" sub="CDC interactive table" badges={[{ label: "Interactive" }, { label: "CDC preview", tone: "mauve" }]} /> },
    mv: {
      role: "flow",
      at: [0.4, 5.0, 4.2, 2.8],
      when: (s) => s.mv,
      view: () => <Node icon={Sigma} title="Interactive MV" sub="on a non-CDC interactive table" t="teal" />,
    },
    result: {
      role: "consumer",
      at: [3.8, 0.1, 4.8, 3.9],
      when: (s) => !!s.q,
      view: (s) => <Query title={s.q!.title} sql={s.q!.sql} count={s.q!.count} unit={s.q!.unit} note={s.q!.note} />,
    },
    rollup: {
      role: "consumer",
      at: [5.2, 5.0, 3.4, 2.8],
      when: (s) => s.mv,
      view: () => <Node icon={BarChart3} title="Rollup query" sub="reads the MV" t="teal" status={{ label: "precomputed", tone: "teal" }} />,
    },
  },
  wires: [
    { from: "table", to: "result", when: (s) => !!s.q },
    { from: "result", to: "feed", when: (s) => s.on.includes("feed") },
    { from: "result", to: "dash", when: (s) => s.on.includes("dash") },
    { from: "result", to: "audit", when: (s) => s.on.includes("audit") },
    { from: "mv", to: "rollup", when: (s) => s.mv },
  ],
  beats: [
    {
      id: "feed",
      label: "Current reads",
      caption: "The tenant feed reads with LATEST_DEDUP and sees the newest row per key.",
      run: ({ send, step }) => {
        step(300, (s) => { s.on = ["feed"]; s.focus = ["feed", "table", "result"]; });
        send("feed", "table", "LATEST_DEDUP", { ms: 800, tone: "green", request: true });
        step(700, (s) => { s.q = { title: "Tenant feed", sql: "DEDUP_OPTION = LATEST_DEDUP", count: 50, unit: "events", note: { label: "current", tone: "green" } }; s.nods = ["result"]; });
      },
    },
    {
      id: "dash",
      label: "Default reads",
      caption: "The dashboard uses the default LAST_DEDUP, which does less work but lags behind.",
      run: ({ send, step }) => {
        step(300, (s) => { s.on = [...s.on, "dash"]; s.focus = ["dash", "table", "result"]; });
        send("dash", "table", "LAST_DEDUP", { ms: 800, tone: "blue", request: true });
        step(700, (s) => { s.q = { title: "Dashboard", sql: "default DEDUP_OPTION", count: 48, unit: "events", note: { label: "as of last merge", tone: "blue" } }; s.nods = ["result"]; });
      },
    },
    {
      id: "audit",
      label: "All versions",
      caption: "The audit report reads with LATEST_ALL and receives every stored version.",
      run: ({ send, step }) => {
        step(300, (s) => { s.on = [...s.on, "audit"]; s.focus = ["audit", "table", "result"]; });
        send("audit", "table", "LATEST_ALL", { ms: 800, tone: "peach", request: true });
        step(700, (s) => { s.q = { title: "Audit report", sql: "DEDUP_OPTION = LATEST_ALL", count: 63, unit: "versions", note: { label: "includes duplicates", tone: "peach" } }; s.nods = ["result"]; });
      },
    },
    {
      id: "mv",
      label: "Pre-aggregate",
      caption: "A repeated aggregation is served from an interactive materialized view.",
      run: ({ send, step }) => {
        step(600, (s) => { s.mv = true; s.focus = ["mv", "rollup"]; s.nods = ["mv"]; });
        send("mv", "rollup", "totals", { ms: 700, tone: "teal", arrive: (s) => { s.nods = ["rollup"]; } });
      },
    },
  ],
});
