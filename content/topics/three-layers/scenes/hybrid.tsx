import { HardDrive, Search, Server } from "lucide-react";
import type { ReactNode } from "react";
import { Node } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// The docs describe Snowflake as a hybrid: one central repository every
// compute node can reach (shared-disk), and massively parallel clusters where
// each node works on, and stores locally, a portion of the data (shared-nothing).

const NODES = ["n1", "n2", "n3"] as const;
type N = (typeof NODES)[number];
type S = Base & { working: boolean; local: boolean; done: boolean };

export default defineScene<S>({
  id: "tl-hybrid",
  title: "Shared-disk and shared-nothing",
  seed: 104,
  grid: { cols: 12, rows: 6.2 },
  init: () => ({ working: false, local: false, done: false }),
  actors: {
    storage: {
      role: "source",
      at: [0, 1.2, 3.2, 3.8],
      view: () => <Node icon={HardDrive} title="Central storage" sub="all persisted data" badges={[{ label: "shared by all nodes" }]} />,
    },
    ...Object.fromEntries(NODES.map((n, i) => [n, {
      role: "flow" as const,
      at: [4.4, i * 2.1, 3.4, 1.9] as [number, number, number, number],
      view: (s: S) => (
        <Node icon={Server} title={`Node ${i + 1}`} sub={s.local ? `portion ${i + 1} held locally` : s.working ? `working on part ${i + 1}` : "compute node"}
              t={s.working ? "blue" : undefined} />
      ),
    }])) as Record<N, { role: "flow"; at: [number, number, number, number]; view: (s: S) => ReactNode }>,
    query: {
      role: "consumer",
      at: [9.0, 1.8, 3.0, 2.6],
      view: (s) => <Node icon={Search} title="A query" sub="one SELECT" status={s.done ? { label: "answered", tone: "green" } : s.working ? { label: "in parallel", tone: "blue" } : undefined} />,
    },
  },
  wires: [...NODES.map((n) => ({ from: "storage", to: n })), ...NODES.map((n) => ({ from: n, to: "query" }))],
  beats: [
    {
      id: "shared",
      label: "One repository",
      caption: "As in a shared-disk system, persisted data sits in one central repository that every compute node can access.",
      run: ({ step }) => {
        step(900, (s) => { s.focus = ["storage", ...NODES]; s.nods = ["storage"]; });
      },
    },
    {
      id: "parallel",
      label: "In parallel",
      caption: "As in a shared-nothing system, a query is processed by a massively parallel compute cluster, each node taking part of the work.",
      run: ({ step, sendAll }) => {
        step(300, (s) => { s.focus = ["query", ...NODES]; });
        sendAll(NODES.map((n, i) => ({ from: "query", to: n, label: `part ${i + 1}`, request: true })), { ms: 800, arrive: (s) => { s.working = true; } });
      },
    },
    {
      id: "local",
      label: "Local portions",
      caption: "Each node in the cluster stores a portion of the data set locally.",
      run: ({ step, sendAll }) => {
        step(300, (s) => { s.focus = ["storage", ...NODES]; });
        sendAll(NODES.map((n) => ({ from: "storage", to: n, label: "portion", tone: "teal" as const })), { ms: 800, arrive: (s) => { s.local = true; s.nods = [...NODES]; } });
      },
    },
    {
      id: "answer",
      label: "Answer",
      caption: "The nodes' results make up the answer to the query.",
      run: ({ step, sendAll }) => {
        step(300, (s) => { s.focus = [...NODES, "query"]; });
        sendAll(NODES.map((n) => ({ from: n, to: "query", label: "rows", tone: "green" as const })), { ms: 800, arrive: (s) => { s.done = true; s.working = false; s.nods = ["query"]; } });
        step(500, (s) => { s.focus = []; });
      },
    },
  ],
});
