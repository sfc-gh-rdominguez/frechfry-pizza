import { Database, Search, Zap } from "lucide-react";
import { Node } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// Resizing a running warehouse: the query already running keeps the
// resources it started with; queued and new queries use the added resources
// once they are provisioned. Loads are illustrative.

type Q = "idle" | "running" | "queued" | "done";
type S = Base & { size: "MEDIUM" | "LARGE"; prov: "" | "provisioning" | "ready"; q1: Q; q2: Q; q3: Q; load: number; down: boolean };

const QTONE = { idle: "overlay", running: "blue", queued: "yellow", done: "green" } as const;
const q = (title: string, sub: string, st: Q) => <Node icon={Search} title={title} sub={sub} status={st === "idle" ? undefined : { label: st, tone: QTONE[st] }} />;

export default defineScene<S>({
  id: "vw-resize",
  title: "Resizing a running warehouse",
  seed: 304,
  grid: { cols: 12, rows: 7.4 },
  init: () => ({ size: "MEDIUM", prov: "", q1: "idle", q2: "idle", q3: "idle", load: 0.2, down: false }),
  actors: {
    table: { role: "source", at: [0, 2.5, 2.8, 2.4], view: () => <Node icon={Database} title="ORDERS" sub="table in storage" /> },
    wh: {
      role: "flow",
      at: [3.6, 2.0, 4.4, 3.4],
      view: (s) => (
        <Node icon={Zap} title="REPORT_WH" sub="running" t="blue"
              badges={[{ label: s.size, tone: s.size === "LARGE" ? "blue" : undefined }, ...(s.prov ? [{ label: s.prov, tone: s.prov === "ready" ? ("green" as const) : ("yellow" as const) }] : [])]}
              meter={{ value: s.load, label: s.down ? "cache of removed resources dropped" : "resources in use", tone: s.load > 0.85 ? "peach" : "blue" }} />
      ),
    },
    q1: { role: "consumer", at: [8.8, 0, 3.2, 2.4], view: (s) => q("Query 1", "running", s.q1) },
    q2: { role: "consumer", at: [8.8, 2.5, 3.2, 2.4], view: (s) => q("Query 2", "waiting", s.q2) },
    q3: { role: "consumer", at: [8.8, 5.0, 3.2, 2.4], view: (s) => q("Query 3", "sent later", s.q3) },
  },
  wires: [
    { from: "table", to: "wh" },
    { from: "wh", to: "q1" },
    { from: "wh", to: "q2" },
    { from: "wh", to: "q3" },
  ],
  beats: [
    {
      id: "busy",
      label: "Busy",
      caption: "On a Medium warehouse, Query 1 runs and Query 2 is queued for lack of resources.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["wh", "q1", "q2"]; });
        send("q1", "wh", "SELECT", { request: true, ms: 500, arrive: (s) => { s.q1 = "running"; s.load = 0.95; } });
        send("q2", "wh", "SELECT", { request: true, ms: 500, arrive: (s) => { s.q2 = "queued"; s.shakes = ["q2"]; } });
      },
    },
    {
      id: "resize",
      label: "Resize",
      caption: "The warehouse is resized to Large while running; Query 1 keeps the resources it started with.",
      run: ({ step }) => {
        step(700, (s) => { s.size = "LARGE"; s.prov = "provisioning"; s.focus = ["wh", "q1"]; s.nods = ["wh"]; });
        step(700, (s) => { s.q1 = "running"; });
      },
    },
    {
      id: "queued",
      label: "Queued and new",
      caption: "Once the added resources are provisioned, the queued Query 2 and the new Query 3 use them.",
      run: ({ step, send, sendAll }) => {
        step(500, (s) => { s.prov = "ready"; s.load = 0.6; s.focus = ["table", "wh", "q2", "q3"]; });
        send("q3", "wh", "SELECT", { request: true, ms: 500, arrive: (s) => { s.q2 = "running"; s.q3 = "running"; s.load = 0.8; } });
        send("table", "wh", "data", { ms: 550 });
        sendAll([{ from: "wh", to: "q1", label: "rows", tone: "green" }, { from: "wh", to: "q2", label: "rows", tone: "green" }, { from: "wh", to: "q3", label: "rows", tone: "green" }],
          { ms: 600, arrive: (s) => { s.q1 = "done"; s.q2 = "done"; s.q3 = "done"; s.load = 0.2; s.nods = ["q1", "q2", "q3"]; } });
      },
    },
    {
      id: "down",
      label: "Size down",
      caption: "Resizing back down removes compute resources, and the cache held by those resources is dropped.",
      run: ({ step }) => {
        step(900, (s) => { s.size = "MEDIUM"; s.prov = ""; s.down = true; s.focus = ["wh"]; s.shakes = ["wh"]; });
      },
    },
  ],
});
