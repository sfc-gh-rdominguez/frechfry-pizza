import { Database, User, Zap } from "lucide-react";
import { Node, Timeline } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// A warehouse is a cluster of compute resources that a session uses to run
// statements. It is resumed, runs work once provisioned, and is suspended,
// letting statements already executing finish first. Timings are illustrative.

type State = "suspended" | "provisioning" | "running" | "quiescing";
type Band = { from: number; to: number; label: string; tone?: "blue" | "green" | "yellow" | "overlay" };
type S = Base & { wh: State; inUse: boolean; answered: number; now: number; bands: Band[] };

const TONE = { suspended: "overlay", provisioning: "yellow", running: "green", quiescing: "peach" } as const;

export default defineScene<S>({
  id: "vw-cluster",
  title: "A warehouse: a cluster of compute resources",
  seed: 301,
  grid: { cols: 12, rows: 6.4 },
  init: () => ({ wh: "suspended", inUse: false, answered: 0, now: 0, bands: [] }),
  actors: {
    table: { role: "source", at: [0, 0.4, 2.8, 2.4], view: () => <Node icon={Database} title="ORDERS" sub="table in storage" /> },
    wh: {
      role: "flow",
      at: [3.6, 0.4, 4.2, 2.4],
      view: (s) => <Node icon={Zap} title="ANALYST_WH" sub="X-Small · standard" t={s.wh === "running" ? "blue" : undefined}
                         status={{ label: s.wh, tone: TONE[s.wh] }} />,
    },
    user: {
      role: "consumer",
      at: [8.6, 0.2, 3.4, 3.0],
      view: (s) => <Node icon={User} title="Session" sub={s.inUse ? "uses ANALYST_WH" : "no warehouse yet"}
                         status={s.answered ? { label: "results", tone: "green" } : undefined} />,
    },
    tl: {
      role: "aside",
      at: [0, 3.6, 12, 2.4],
      view: (s) => <Timeline title="Warehouse state (illustrative seconds)" span={60} unit="s" cursor={s.now} ticks={[]} bands={s.bands} />,
    },
  },
  wires: [
    { from: "table", to: "wh" },
    { from: "wh", to: "user" },
  ],
  beats: [
    {
      id: "current",
      label: "Current warehouse",
      caption: "The session sets ANALYST_WH as its current warehouse; the warehouse is still suspended.",
      run: ({ step }) => {
        step(400, (s) => { s.focus = ["user"]; });
        step(800, (s) => { s.inUse = true; s.focus = ["user", "wh"]; s.nods = ["user"]; });
      },
    },
    {
      id: "resume",
      label: "Resume",
      caption: "Resuming the warehouse provisions its compute resources; statements start once they are provisioned.",
      run: ({ step, send }) => {
        send("user", "wh", "RESUME", { request: true, ms: 600, arrive: (s) => { s.wh = "provisioning"; s.now = 4; s.bands = [{ from: 0, to: 4, label: "provisioning", tone: "yellow" }]; } });
        step(800, (s) => { s.wh = "running"; s.now = 6; s.bands = [{ from: 0, to: 4, label: "provisioning", tone: "yellow" }, { from: 4, to: 6, label: "running", tone: "green" }]; s.nods = ["wh"]; });
      },
    },
    {
      id: "run",
      label: "Run a query",
      caption: "A query submitted in the session runs on the warehouse, which reads ORDERS from storage.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["table", "wh", "user"]; });
        send("user", "wh", "SELECT", { request: true, ms: 550 });
        send("table", "wh", "data", { ms: 600 });
        send("wh", "user", "rows", { ms: 550, tone: "green", arrive: (s) => { s.answered = 1; s.now = 40; s.bands = [s.bands[0], { from: 4, to: 40, label: "running", tone: "green" }]; s.nods = ["user"]; } });
      },
    },
    {
      id: "suspend",
      label: "Suspend",
      caption: "On suspend, idle resources shut down at once and busy ones finish their statements first, then the warehouse is suspended.",
      run: ({ step, send }) => {
        send("user", "wh", "SUSPEND", { request: true, ms: 600, arrive: (s) => { s.wh = "quiescing"; s.now = 48; s.bands = [s.bands[0], s.bands[1], { from: 40, to: 48, label: "quiesce", tone: "overlay" }]; } });
        step(900, (s) => { s.wh = "suspended"; s.now = 60; s.focus = ["wh", "tl"]; s.nods = ["wh"]; });
      },
    },
  ],
});
