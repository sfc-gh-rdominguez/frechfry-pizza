import { Database, Layers, RefreshCw, Snowflake, Split, Zap } from "lucide-react";
import { Node } from "@/components/actors";
import { defineScene, type Base, type Tone } from "@/lib/engine/scene";

// Two building blocks: the interactive warehouse that runs the queries, and
// the tables it reads. Every Snowflake table type can be queried; the docs
// rank them for this workload.

type Kind = "standard" | "dynamic" | "interactive" | "iceberg" | "hybrid";
type S = Base & { shown: Kind[]; wh: boolean };

const KINDS: Record<Kind, { icon: typeof Database; title: string; sub: string; badge: { label: string; tone: Tone } }> = {
  standard: { icon: Database, title: "Standard table", sub: "same performance as interactive", badge: { label: "best default", tone: "green" } },
  dynamic: { icon: RefreshCw, title: "Dynamic table", sub: "similar to standard, refreshes", badge: { label: "supported", tone: "teal" } },
  interactive: { icon: Layers, title: "Interactive table", sub: "consistent latency", badge: { label: "supported", tone: "teal" } },
  iceberg: { icon: Snowflake, title: "Iceberg table", sub: "flexible, slower", badge: { label: "lower performance", tone: "yellow" } },
  hybrid: { icon: Split, title: "Hybrid table", sub: "for joins only", badge: { label: "not recommended", tone: "red" } },
};
const ORDER: Kind[] = ["standard", "dynamic", "interactive", "iceberg", "hybrid"];
const POS: Record<Kind, [number, number]> = { standard: [0, 0], dynamic: [0, 1.55], interactive: [0, 3.1], iceberg: [0, 4.65], hybrid: [0, 6.2] };

export default defineScene<S>({
  id: "wi-building-blocks",
  title: "Interactive warehouses and the tables they read",
  seed: 12,
  grid: { cols: 12, rows: 7.7 },
  init: () => ({ shown: [], wh: false }),
  actors: {
    iwh: {
      role: "consumer",
      at: [7.0, 2.55, 3.6, 2.6],
      view: (s) => (
        <Node icon={Zap} title="Interactive warehouse" sub="low-latency query engine" t={s.wh ? "blue" : undefined}
              status={s.wh ? { label: "running", tone: "green" } : { label: "not created", tone: "overlay" }}
              badges={[{ label: `${s.shown.length} table types` }]} />
      ),
    },
    ...Object.fromEntries(ORDER.map((k) => [k, {
      role: "source" as const,
      at: [POS[k][0], POS[k][1], 4.6, 1.5] as [number, number, number, number],
      when: (s: S) => s.shown.includes(k),
      view: () => { const d = KINDS[k]; return <Node icon={d.icon} title={d.title} sub={d.sub} badges={[d.badge]} t={k === "standard" ? "green" : k === "hybrid" ? "red" : undefined} />; },
    }])),
  },
  wires: ORDER.map((k) => ({ from: k, to: "iwh", dashed: k === "hybrid" || k === "iceberg", when: (s: S) => s.shown.includes(k) })),
  beats: [
    {
      id: "warehouse",
      label: "The warehouse",
      caption: "An interactive warehouse is created and resumed; it is the engine that runs the queries.",
      run: ({ step }) => {
        step(500, (s) => { s.focus = ["iwh"]; });
        step(800, (s) => { s.wh = true; s.nods = ["iwh"]; });
      },
    },
    {
      id: "standard",
      label: "Standard tables",
      caption: "Existing standard tables can be queried directly and are the recommended default.",
      run: ({ send, step }) => {
        step(300, (s) => { s.shown = ["standard"]; s.focus = ["iwh", "standard"]; });
        send("iwh", "standard", "SELECT", { ms: 700, tone: "green", request: true, arrive: (s) => { s.nods = ["standard"]; } });
      },
    },
    {
      id: "dynamic-interactive",
      label: "Dynamic, interactive",
      caption: "Dynamic tables and interactive tables are also served, with performance similar to standard tables.",
      run: ({ sendAll, step }) => {
        step(300, (s) => { s.shown = ["standard", "dynamic", "interactive"]; s.focus = ["iwh", "dynamic", "interactive"]; });
        sendAll([{ from: "iwh", to: "dynamic", label: "SELECT", request: true }, { from: "iwh", to: "interactive", label: "SELECT", request: true }], {
          ms: 700, arrive: (s) => { s.nods = ["dynamic", "interactive"]; },
        });
      },
    },
    {
      id: "iceberg",
      label: "Iceberg tables",
      caption: "Iceberg tables can be queried in place, with lower performance than the other types.",
      run: ({ send, step }) => {
        step(300, (s) => { s.shown = [...s.shown, "iceberg"]; s.focus = ["iwh", "iceberg"]; });
        send("iwh", "iceberg", "SELECT", { ms: 1100, tone: "yellow", request: true });
      },
    },
    {
      id: "hybrid",
      label: "Hybrid tables",
      caption: "Hybrid tables can take part in a query, for example a join, but are not recommended for this workload.",
      run: ({ send, step }) => {
        step(300, (s) => { s.shown = [...ORDER]; s.focus = ["iwh", "hybrid"]; });
        send("iwh", "hybrid", "JOIN", { ms: 1100, tone: "red", request: true, arrive: (s) => { s.shakes = ["hybrid"]; } });
        step(700, (s) => { s.focus = []; });
      },
    },
  ],
});
