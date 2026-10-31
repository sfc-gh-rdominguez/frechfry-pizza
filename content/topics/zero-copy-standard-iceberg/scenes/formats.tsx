import { Zap } from "lucide-react";
import { Node, Row } from "@/components/actors";
import { defineScene, type Base, type Tone } from "@/lib/engine/scene";

// One interactive warehouse, five table types. Each beat queries one type and
// shows how the documentation characterises it for interactive analytics.

type Kind = { id: string; title: string; sub: string; verdict: string; tone: Tone };
type S = Base & { shown: string[] };

const KINDS: Kind[] = [
  { id: "standard", title: "Standard", sub: "CREATE TABLE", verdict: "best default · same performance as interactive", tone: "green" },
  { id: "dynamic", title: "Dynamic", sub: "TARGET_LAG pipeline", verdict: "similar to standard · dynamic updates", tone: "green" },
  { id: "interactive", title: "Interactive", sub: "CREATE INTERACTIVE TABLE", verdict: "consistent latency · future capabilities", tone: "blue" },
  { id: "iceberg", title: "Iceberg", sub: "open format, your storage", verdict: "most flexible · lower performance", tone: "yellow" },
  { id: "hybrid", title: "Hybrid", sub: "row-oriented", verdict: "compatibility only · not recommended", tone: "red" },
];

const H = 1.12;
const GAP = 0.2;

export default defineScene<S>({
  id: "zc-formats",
  title: "Five table types on one interactive warehouse",
  seed: 63,
  grid: { cols: 12, rows: 6.4 },
  init: () => ({ shown: [] }),
  actors: {
    iwh: { role: "consumer", at: [8.6, 2.0, 3.4, 2.4], view: (s) => <Node icon={Zap} title="Interactive WH" sub="one warehouse" status={{ label: `${s.shown.length} of 5 table types queried`, tone: "blue" }} /> },
    ...Object.fromEntries(KINDS.map((k, i) => [k.id, {
      role: "source" as const,
      at: [0, i * (H + GAP), 7.4, H] as [number, number, number, number],
      view: (s: S) => <Row title={k.title} sub={k.sub} t={s.shown.includes(k.id) ? k.tone : undefined} verdict={s.shown.includes(k.id) ? { label: k.verdict, tone: k.tone } : undefined} />,
    }])),
  },
  wires: KINDS.map((k) => ({ from: k.id, to: "iwh", dashed: k.id === "hybrid" })),
  beats: KINDS.map((k, i) => ({
    id: k.id,
    label: `${k.title} tables`,
    caption: [
      "Standard tables are the documented default, with the same performance as interactive tables.",
      "Dynamic tables perform similarly to standard tables and are updated by their refreshes.",
      "Interactive tables are described as best for consistent latency and reserved for future capabilities.",
      "Iceberg tables are the most flexible option and have lower query performance than the others.",
      "Hybrid tables are supported only so they can take part in queries, such as joins, on the warehouse.",
    ][i],
    run: ({ step, send }) => {
      step(300, (s) => { s.focus = ["iwh", k.id]; });
      send("iwh", k.id, "SELECT", { ms: 800, request: true, tone: k.tone, arrive: (s) => { s.shown.push(k.id); s[k.tone === "red" ? "shakes" : "nods"] = [k.id]; } });
      if (i === KINDS.length - 1) step(600, (s) => { s.focus = []; });
    },
  })),
});
