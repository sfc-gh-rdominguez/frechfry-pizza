import { Cable, Radio, Workflow } from "lucide-react";
import { Node, Table, TopicLog } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";
import { produce, topic, type KafkaTopic } from "@/lib/sims/kafka";

// Kafka connector v4 with the high-performance architecture writes straight
// into the interactive table. There's no pipe to create: the first channel
// that targets the table makes a default one, named <TABLE>-STREAMING.

type Row = { id: string; tenant: string; action: string; partition: number; offset: number };
type S = Base & { topic: KafkaTopic; channel: boolean; pipe: boolean; buffered: Row[]; rows: Row[]; last?: string };

const EVENTS = [
  { key: "t-104:e-1", tenant: "t-104", action: "login" },
  { key: "t-221:e-1", tenant: "t-221", action: "export" },
  { key: "t-104:e-2", tenant: "t-104", action: "share" },
  { key: "t-317:e-1", tenant: "t-317", action: "login" },
];

export default defineScene<S>({
  id: "streaming",
  title: "Kafka to an interactive table through Snowpipe Streaming",
  seed: 3,
  grid: { cols: 12, rows: 6 },
  init: () => ({ topic: topic("audit-events", 3), channel: false, pipe: false, buffered: [], rows: [] }),
  actors: {
    producer: { role: "source", at: [0, 1.6, 1.9, 2.2], view: () => <Node icon={Radio} title="Producers" sub="keyed by event" /> },
    topic: { role: "flow", at: [2.6, 0.9, 3.2, 3.6], view: (s) => <TopicLog name="audit-events" partitions={s.topic.partitions} highlight={s.last} /> },
    connector: {
      role: "flow",
      at: [6.5, 1.3, 2.1, 2.8],
      view: (s) => (
        <Node icon={Cable} title="Connector v4" sub="streaming v2" t={s.channel ? "blue" : undefined}
              status={s.channel ? { label: "channel open", tone: "green" } : { label: "idle", tone: "overlay" }}
              meter={s.buffered.length ? { value: s.buffered.length / EVENTS.length, label: "buffered", tone: "sky" } : undefined} />
      ),
    },
    pipe: {
      role: "flow",
      at: [6.1, 4.45, 3.0, 1.45],
      when: (s) => s.pipe,
      view: () => <Node icon={Workflow} title="Default pipe" sub="AUDIT_EVENTS-STREAMING" t="mauve" />,
    },
    table: {
      role: "consumer",
      at: [9.2, 0.4, 2.8, 5.2],
      view: (s) => (
        <Table title="AUDIT_EVENTS" sub="interactive table" badges={[{ label: "Interactive" }, { label: "CLUSTER BY tenant, hour", tone: "overlay" }]}
               columns={["tenant", "action"]} rows={s.rows.map((r) => ({ id: r.id, cells: [r.tenant, r.action] }))} empty="Waiting for rows" />
      ),
    },
  },
  wires: [
    { from: "producer", to: "topic" },
    { from: "topic", to: "connector" },
    { from: "connector", to: "table" },
    { from: "connector", to: "pipe", dashed: true, when: (s) => s.pipe },
  ],
  beats: [
    {
      id: "produce",
      label: "Produce to partitions",
      caption: "Keyed events are appended to partitions. Records with the same key go to the same partition.",
      run: ({ send, step }) => {
        step(400, (s) => { s.focus = ["producer", "topic"]; });
        for (const e of EVENTS) {
          send("producer", "topic", e.action, {
            ms: 650,
            arrive: (s) => { produce(s.topic, e.key, e.action); s.last = e.key; },
          });
        }
      },
    },
    {
      id: "channel",
      label: "Open a channel",
      caption: "The connector opens a Snowpipe Streaming channel. The first channel creates the default pipe AUDIT_EVENTS-STREAMING.",
      run: ({ step }) => {
        step(600, (s) => { s.focus = ["connector"]; s.last = undefined; });
        step(800, (s) => { s.channel = true; s.nods = ["connector"]; });
        step(900, (s) => { s.pipe = true; s.focus = ["connector", "pipe"]; });
      },
    },
    {
      id: "read",
      label: "Read and buffer",
      caption: "The connector reads from each partition and buffers the rows.",
      run: ({ send }) => {
        EVENTS.forEach((e, i) => {
          send("topic", "connector", e.action, {
            ms: 500,
            arrive: (s) => {
              s.focus = ["topic", "connector"];
              const partition = s.topic.partitions.findIndex((log) => log.some((r) => r.key === e.key));
              const offset = s.topic.partitions[partition].find((r) => r.key === e.key)!.offset;
              s.buffered.push({ id: `${e.key}-${i}`, tenant: e.tenant, action: e.action, partition, offset });
            },
          });
        });
      },
    },
    {
      id: "flush",
      label: "Flush into the table",
      caption: "The buffered rows are flushed into the interactive table and can be queried.",
      run: ({ sendAll }) => {
        sendAll(EVENTS.map((e) => ({ from: "connector", to: "table", label: e.action })), {
          arrive: (s) => { s.rows = [...s.buffered]; s.buffered = []; s.focus = ["connector", "table"]; s.nods = ["table"]; },
        });
      },
    },
  ],
});
