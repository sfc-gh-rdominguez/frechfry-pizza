import { Database, Radio, Users, Warehouse, Waves, Zap } from "lucide-react";
import { Node, Timeline } from "@/components/actors";
import { defineScene, type Base, type Tone } from "@/lib/engine/scene";

// Two ways to keep an interactive table current. Auto-refresh re-derives the
// table from a source with SQL, at least a minute behind. Streaming
// ingestion writes rows straight in, seconds behind. Timings are illustrative.

type Lane = { ticks: { at: number; label: string; tone?: Tone }[]; now?: number; band?: boolean; fit?: string };
type S = Base & { refresh: Lane; stream: Lane; hot?: string };

const SPAN = 90;

export default defineScene<S>({
  id: "ar-paths",
  title: "Auto-refresh and streaming ingestion",
  seed: 44,
  grid: { cols: 12, rows: 7 },
  init: () => ({ refresh: { ticks: [] }, stream: { ticks: [] } }),
  actors: {
    src: { role: "source", at: [0, 0, 2.2, 1.9], view: (s) => <Node icon={Database} title="Source table" sub="batch loads, DML" t={s.hot === "src" ? "blue" : undefined} /> },
    wh: { role: "flow", at: [2.8, 0, 2.6, 1.9], view: (s) => <Node icon={Warehouse} title="Refresh WH" sub="TARGET_LAG ≥ 60 s" t={s.hot === "wh" ? "green" : undefined} /> },
    it1: {
      role: "flow",
      at: [6.0, 0, 2.6, 1.9],
      view: (s) => <Node icon={Zap} title="Auto-refresh" sub="AS SELECT … GROUP BY" badges={s.refresh.fit ? [{ label: s.refresh.fit, tone: "green" }] : undefined} />,
    },
    tl1: {
      role: "aside",
      at: [0, 2.05, 8.6, 1.3],
      view: (s) => <Timeline title="Change → queryable" span={SPAN} unit="s" ticks={s.refresh.ticks} cursor={s.refresh.now}
                             bands={s.refresh.band ? [{ from: 5, to: 65, label: "lag", tone: "yellow" }] : []} />,
    },
    kafka: { role: "source", at: [0, 3.55, 2.2, 1.9], view: (s) => <Node icon={Radio} title="Kafka" sub="event stream" t={s.hot === "kafka" ? "blue" : undefined} /> },
    sps: { role: "flow", at: [2.8, 3.55, 2.6, 1.9], view: (s) => <Node icon={Waves} title="Snowpipe Streaming" sub="row ingestion" t={s.hot === "sps" ? "teal" : undefined} /> },
    it2: {
      role: "flow",
      at: [6.0, 3.55, 2.6, 1.9],
      view: (s) => <Node icon={Zap} title="Streamed table" sub="rows as they arrive" badges={s.stream.fit ? [{ label: s.stream.fit, tone: "teal" }] : undefined} />,
    },
    tl2: {
      role: "aside",
      at: [0, 5.6, 8.6, 1.3],
      view: (s) => <Timeline title="Event → queryable" span={SPAN} unit="s" ticks={s.stream.ticks} cursor={s.stream.now} t="teal" />,
    },
    app: { role: "consumer", at: [9.2, 0, 2.8, 5.45], view: () => <Node icon={Users} title="Queries" sub="dashboards, APIs" /> },
  },
  wires: [
    { from: "src", to: "wh" },
    { from: "wh", to: "it1" },
    { from: "kafka", to: "sps" },
    { from: "sps", to: "it2" },
    { from: "it1", to: "app" },
    { from: "it2", to: "app" },
  ],
  beats: [
    {
      id: "refresh-path",
      label: "Through a refresh",
      caption: "A change to the source becomes queryable at the next refresh, up to one target lag later.",
      run: ({ step, send }) => {
        step(400, (s) => { s.focus = ["src", "wh", "it1", "tl1"]; s.hot = "src"; s.refresh.now = 5; s.refresh.ticks.push({ at: 5, label: "change", tone: "blue" }); });
        step(500, (s) => { s.refresh.band = true; });
        step(900, (s) => { s.refresh.now = 50; s.hot = "wh"; });
        send("src", "wh", "changes", { ms: 600 });
        send("wh", "it1", "refresh", { ms: 700, tone: "green", arrive: (s) => { s.hot = undefined; s.refresh.now = 55; s.refresh.ticks.push({ at: 55, label: "queryable", tone: "green" }); s.nods = ["it1"]; } });
      },
    },
    {
      id: "stream-path",
      label: "Through streaming",
      caption: "A streamed event is written directly to the table and is queryable seconds after it arrives.",
      run: ({ step, send }) => {
        step(400, (s) => { s.focus = ["kafka", "sps", "it2", "tl2"]; s.hot = "kafka"; s.stream.now = 5; s.stream.ticks.push({ at: 5, label: "event", tone: "blue" }); });
        send("kafka", "sps", "evt", { ms: 600, arrive: (s) => { s.hot = "sps"; s.stream.now = 7; } });
        send("sps", "it2", "row", { ms: 600, tone: "teal", arrive: (s) => { s.hot = undefined; s.stream.now = 9; s.stream.ticks.push({ at: 9, label: "queryable", tone: "teal" }); s.nods = ["it2"]; } });
      },
    },
    {
      id: "refresh-fit",
      label: "When auto-refresh fits",
      caption: "Auto-refresh fits data that is already in Snowflake and needs SQL reshaping, with a minute or more of lag.",
      run: ({ step }) => { step(900, (s) => { s.refresh.fit = "SQL transform"; s.focus = ["src", "wh", "it1"]; s.nods = ["it1"]; }); },
    },
    {
      id: "stream-fit",
      label: "When streaming fits",
      caption: "Streaming fits event data that must be queryable within seconds of arrival.",
      run: ({ step }) => {
        step(900, (s) => { s.stream.fit = "seconds"; s.focus = ["kafka", "sps", "it2"]; s.nods = ["it2"]; });
        step(600, (s) => { s.focus = []; });
      },
    },
  ],
});
