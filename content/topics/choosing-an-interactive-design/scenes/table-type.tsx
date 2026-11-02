import { ClipboardList, Database, Layers, Radio, Snowflake, TriangleAlert } from "lucide-react";
import { Node } from "@/components/actors";
import { defineScene, type Base, type Tone } from "@/lib/engine/scene";

// A workload's attributes are matched against the table types an
// interactive warehouse can serve. Each beat adds one attribute and lights
// the option the docs associate with it.

type Opt = "standard" | "interactive" | "iceberg" | "cdc" | "hybrid";
type S = Base & { attrs: string[]; pick?: Opt; seen: Opt[] };

const OPTS: { id: Opt; icon: typeof Database; title: string; sub: string; tone: Tone }[] = [
  { id: "standard", icon: Snowflake, title: "Standard", sub: "best default", tone: "blue" },
  { id: "interactive", icon: Database, title: "Interactive", sub: "consistent latency", tone: "teal" },
  { id: "iceberg", icon: Layers, title: "Iceberg", sub: "most flexible", tone: "sky" },
  { id: "cdc", icon: Radio, title: "CDC interactive", sub: "streamed upserts", tone: "mauve" },
  { id: "hybrid", icon: TriangleAlert, title: "Hybrid", sub: "not recommended", tone: "red" },
];

export default defineScene<S>({
  id: "cd-table",
  title: "Choosing a table type",
  seed: 21,
  grid: { cols: 12, rows: 7.7 },
  init: () => ({ attrs: [], seen: [] }),
  actors: {
    work: {
      role: "consumer",
      at: [8.6, 1.6, 3.4, 4.4],
      view: (s) => <Node icon={ClipboardList} title="Workload" sub="what the data needs" t="yellow"
                         badges={s.attrs.length ? s.attrs.map((a) => ({ label: a, tone: "yellow" as const })) : [{ label: "no attributes yet", tone: "overlay" }]} />,
    },
    ...Object.fromEntries(OPTS.map((o, i) => [o.id, {
      role: "source" as const,
      at: [0, 0.1 + i * 1.52, 4.8, 1.42] as [number, number, number, number],
      view: (s: S) => <Node icon={o.icon} title={o.title}
                            sub={s.pick === o.id ? (o.id === "hybrid" ? "not recommended" : `fits · ${o.sub}`) : o.sub}
                            t={s.pick === o.id ? o.tone : s.seen.includes(o.id) ? undefined : "overlay"} />,
    }])),
  },
  wires: OPTS.map((o) => ({ from: o.id, to: "work", dashed: true, when: (s: S) => s.pick === o.id && o.id !== "hybrid" })),
  beats: [
    {
      id: "default",
      label: "The default",
      caption: "A selective query workload with no other requirements fits a standard table.",
      run: ({ step, send }) => {
        step(400, (s) => { s.attrs = ["selective reads"]; s.focus = ["work", ...OPTS.map((o) => o.id)]; });
        step(300, (s) => { s.pick = "standard"; s.seen = ["standard"]; });
        send("work", "standard", "default", { ms: 800, request: true, tone: "blue", arrive: (s) => { s.nods = ["standard"]; } });
      },
    },
    {
      id: "latency",
      label: "Consistent latency",
      caption: "A requirement for consistent query latency points to an interactive table.",
      run: ({ step, send }) => {
        step(400, (s) => { s.attrs = [...s.attrs, "consistent latency"]; s.pick = "interactive"; s.seen = [...s.seen, "interactive"]; });
        send("work", "interactive", "latency", { ms: 800, request: true, tone: "teal", arrive: (s) => { s.nods = ["interactive"]; } });
      },
    },
    {
      id: "flex",
      label: "Flexibility",
      caption: "A need for flexibility in table format fits an Iceberg table, at lower query performance.",
      run: ({ step, send }) => {
        step(400, (s) => { s.attrs = [...s.attrs, "flexibility"]; s.pick = "iceberg"; s.seen = [...s.seen, "iceberg"]; });
        send("work", "iceberg", "flexible", { ms: 800, request: true, tone: "sky", arrive: (s) => { s.nods = ["iceberg"]; } });
      },
    },
    {
      id: "cdc",
      label: "Streamed upserts",
      caption: "Streamed changes that need deduplication by key fit a CDC-enabled interactive table.",
      run: ({ step, send }) => {
        step(400, (s) => { s.attrs = [...s.attrs, "streamed upserts"]; s.pick = "cdc"; s.seen = [...s.seen, "cdc"]; });
        send("work", "cdc", "PK + VERSION BY", { ms: 800, request: true, tone: "mauve", arrive: (s) => { s.nods = ["cdc"]; } });
      },
    },
    {
      id: "hybrid",
      label: "Hybrid tables",
      caption: "Hybrid tables are supported only for compatibility, such as a join, and are not recommended.",
      run: ({ step }) => { step(900, (s) => { s.pick = "hybrid"; s.seen = [...s.seen, "hybrid"]; s.shakes = ["hybrid"]; s.focus = ["work", "hybrid"]; }); },
    },
  ],
});
