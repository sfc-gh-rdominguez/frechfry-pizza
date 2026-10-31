import { Database, FileInput, LayoutDashboard, Radio, RefreshCw, Snowflake, Zap } from "lucide-react";
import { Node } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// Three ways data reaches an interactive warehouse. Each beat lights one
// path and sends a packet along it.

type Path = "refresh" | "stream" | "zero";
type S = Base & { lit: Path[]; active?: Path; fresh: Record<Path, string> };

const row = (r: number) => 0.2 + r * 2.05;

export default defineScene<S>({
  id: "cd-ingest",
  title: "Choosing an ingestion path",
  seed: 22,
  grid: { cols: 12, rows: 6.2 },
  init: () => ({ lit: [], fresh: { refresh: "", stream: "", zero: "" } }),
  actors: {
    dml: { role: "source", at: [0, row(0), 2.4, 1.7], view: (s) => <Node icon={FileInput} title="Batch / DML" sub="loads, updates" t={s.active === "refresh" ? "blue" : undefined} /> },
    src: { role: "source", at: [3.0, row(0), 2.4, 1.7], view: (s) => <Node icon={Snowflake} title="Source table" sub="standard" t={s.active === "refresh" ? "blue" : undefined} /> },
    ait: {
      role: "flow",
      at: [6.0, row(0), 2.8, 1.7],
      view: (s) => <Node icon={RefreshCw} title="Interactive table" sub="TARGET_LAG auto-refresh" t={s.lit.includes("refresh") ? "teal" : "overlay"}
                         status={s.fresh.refresh ? { label: s.fresh.refresh, tone: "teal" } : undefined} />,
    },
    kafka: { role: "source", at: [0, row(1), 2.4, 1.7], view: (s) => <Node icon={Radio} title="Kafka" sub="event stream" t={s.active === "stream" ? "mauve" : undefined} /> },
    sit: {
      role: "flow",
      at: [6.0, row(1), 2.8, 1.7],
      view: (s) => <Node icon={Database} title="Interactive table" sub="Snowpipe Streaming" badges={[{ label: "preview", tone: "mauve" }]} t={s.lit.includes("stream") ? "mauve" : "overlay"}
                         status={s.fresh.stream ? { label: s.fresh.stream, tone: "mauve" } : undefined} />,
    },
    std: {
      role: "source",
      at: [3.0, row(2), 2.4, 1.7],
      view: (s) => <Node icon={Snowflake} title="Existing table" sub="standard or Iceberg" t={s.lit.includes("zero") ? "sky" : "overlay"}
                         status={s.fresh.zero ? { label: s.fresh.zero, tone: "sky" } : undefined} />,
    },
    iwh: {
      role: "flow",
      at: [9.4, row(1), 2.6, 3.75],
      view: (s) => <Node icon={Zap} title="IWH" sub="interactive warehouse" t={s.lit.length ? "green" : undefined}
                         badges={s.lit.map((p) => ({ label: p === "refresh" ? "refreshed" : p === "stream" ? "streamed" : "zero-copy", tone: "green" as const }))} />,
    },
    app: { role: "consumer", at: [9.8, row(0), 2.2, 1.7], view: (s) => <Node icon={LayoutDashboard} title="App" sub="queries" t={s.lit.length ? "green" : undefined} /> },
  },
  wires: [
    { from: "dml", to: "src" },
    { from: "src", to: "ait", label: "refresh" },
    { from: "ait", to: "iwh" },
    { from: "kafka", to: "sit", label: "channel" },
    { from: "sit", to: "iwh" },
    { from: "std", to: "iwh", label: "no copy" },
    { from: "iwh", to: "app" },
  ],
  beats: [
    {
      id: "refresh",
      label: "Auto-refresh",
      caption: "DML lands on a standard source table, and an auto-refresh interactive table follows it within its target lag.",
      run: ({ send, step }) => {
        step(300, (s) => { s.active = "refresh"; s.focus = ["dml", "src", "ait", "iwh"]; });
        send("dml", "src", "UPDATE", { ms: 700, tone: "blue" });
        send("src", "ait", "refresh", { ms: 800, tone: "teal", arrive: (s) => { s.lit = ["refresh"]; s.fresh.refresh = "within TARGET_LAG"; s.nods = ["ait"]; } });
        send("ait", "iwh", "rows", { ms: 600, tone: "green" });
      },
    },
    {
      id: "stream",
      label: "Streaming",
      caption: "Snowpipe Streaming writes rows directly into an interactive table without staged files.",
      run: ({ send, step }) => {
        step(300, (s) => { s.active = "stream"; s.focus = ["kafka", "sit", "iwh"]; });
        send("kafka", "sit", "rows", { ms: 900, tone: "mauve", arrive: (s) => { s.lit = [...s.lit, "stream"]; s.fresh.stream = "seconds"; s.nods = ["sit"]; } });
        send("sit", "iwh", "rows", { ms: 600, tone: "green" });
      },
    },
    {
      id: "zero",
      label: "Zero-copy",
      caption: "An existing standard or Iceberg table is queried by the interactive warehouse directly, without copying.",
      run: ({ send, step }) => {
        step(300, (s) => { s.active = "zero"; s.focus = ["std", "iwh"]; });
        send("std", "iwh", "query in place", { ms: 900, tone: "sky", arrive: (s) => { s.lit = [...s.lit, "zero"]; s.fresh.zero = "as loaded"; s.nods = ["std", "iwh"]; } });
      },
    },
    {
      id: "all",
      label: "Side by side",
      caption: "All three paths end at the same interactive warehouse and differ in how data arrives.",
      run: ({ step }) => { step(900, (s) => { s.active = undefined; s.focus = []; s.nods = ["iwh"]; }); },
    },
  ],
});
