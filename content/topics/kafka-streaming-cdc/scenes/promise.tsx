import { Cable, Database, Globe, Radio, Search } from "lucide-react";
import { LatencyBudget, Node } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";
import { budget, spend, type Budget } from "@/lib/sims/latency";

// The whole chain, start to finish, with the clock running. The promise is
// measured from the source, not from Kafka, so every hop spends from it.

type S = Base & { budget: Budget; at: "source" | "kafka" | "connector" | "table" | "query"; visible: boolean };

export default defineScene<S>({
  id: "promise",
  title: "End-to-end latency, stage by stage",
  seed: 1,
  grid: { cols: 12, rows: 6 },
  init: () => ({ budget: budget(60), at: "source", visible: false }),
  actors: {
    source: { role: "source", at: [0, 0.4, 1.9, 2.4], view: (s) => <Node icon={Globe} title="Upstream API" sub="tenant activity" t={s.at === "source" ? "blue" : undefined} /> },
    kafka: { role: "flow", at: [2.35, 0.4, 1.9, 2.4], view: (s) => <Node icon={Radio} title="Kafka" sub="audit-events" t={s.at === "kafka" ? "blue" : undefined} /> },
    connector: { role: "flow", at: [4.7, 0.4, 2.1, 2.4], view: (s) => <Node icon={Cable} title="Connector" sub="Snowpipe Streaming" t={s.at === "connector" ? "blue" : undefined} /> },
    table: {
      role: "flow",
      at: [7.25, 0.4, 2.4, 2.4],
      view: (s) => (
        <Node icon={Database} title="Interactive table" sub="AUDIT_EVENTS" t={s.at === "table" || s.at === "query" ? "blue" : undefined}
              status={s.visible ? { label: "queryable", tone: "green" } : undefined} />
      ),
    },
    query: {
      role: "consumer",
      at: [10.1, 0.4, 1.9, 2.4],
      when: (s) => s.at === "query",
      view: () => <Node icon={Search} title="SELECT … WHERE event_id = ?" t="green" />,
    },
    budget: { role: "aside", at: [0, 4.4, 12, 1.5], view: (s) => <LatencyBudget b={s.budget} /> },
  },
  wires: [
    { from: "source", to: "kafka" },
    { from: "kafka", to: "connector" },
    { from: "connector", to: "table" },
    { from: "table", to: "query" },
  ],
  beats: [
    {
      id: "egress",
      label: "Leaves the source",
      caption: "The interval starts when the event leaves the upstream source.",
      run: ({ send, step }) => {
        step(500, (s) => { s.focus = ["source"]; });
        send("source", "kafka", "evt", { arrive: (s) => { s.at = "kafka"; spend(s.budget, "fetch + produce", 4); s.focus = ["source", "kafka"]; } });
      },
    },
    {
      id: "connector",
      label: "Through the connector",
      caption: "The connector reads the record and passes it to Snowpipe Streaming. Its buffer adds to the elapsed time.",
      run: ({ send }) => {
        send("kafka", "connector", "evt", { arrive: (s) => { s.at = "connector"; spend(s.budget, "connector flush", 5); s.focus = ["kafka", "connector"]; } });
      },
    },
    {
      id: "ingest",
      label: "Into the table",
      caption: "Snowpipe Streaming writes the row into the interactive table.",
      run: ({ send }) => {
        send("connector", "table", "row", { arrive: (s) => { s.at = "table"; spend(s.budget, "ingest", 4); s.focus = ["connector", "table"]; } });
      },
    },
    {
      id: "query",
      label: "Queryable",
      caption: "A query returns the row. In this example the total is well under 60 seconds.",
      run: ({ step }) => {
        step(700, (s) => { s.at = "query"; s.focus = ["table", "query"]; });
        step(900, (s) => { s.visible = true; spend(s.budget, "query", 1); s.nods = ["table", "budget"]; });
        step(800, (s) => { s.focus = []; });
      },
    },
  ],
});
