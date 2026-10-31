import { Database, LayoutDashboard, Zap } from "lucide-react";
import { Node, Timeline } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// AUTO_RESUME starts the warehouse when a statement arrives; AUTO_SUSPEND
// suspends it after a period of inactivity (600 s by default). Times are on
// an illustrative 15-minute axis.

type Band = { from: number; to: number; label: string; tone: "green" | "overlay" | "yellow"; lane?: number };
type Tick = { at: number; label: string; tone?: "blue" | "green" | "peach" };
type S = Base & { wh: "suspended" | "running"; answered: number; now: number; bands: Band[]; ticks: Tick[]; idle: boolean };

export default defineScene<S>({
  id: "wb-auto",
  title: "AUTO_SUSPEND and AUTO_RESUME",
  seed: 312,
  grid: { cols: 12, rows: 6.4 },
  init: () => ({ wh: "suspended", answered: 0, now: 0, bands: [], ticks: [], idle: false }),
  actors: {
    table: { role: "source", at: [0, 0.2, 2.8, 2.4], view: () => <Node icon={Database} title="ORDERS" sub="table in storage" /> },
    wh: {
      role: "flow",
      at: [3.6, 0.2, 4.4, 2.4],
      view: (s) => <Node icon={Zap} title="REPORT_WH" sub="AUTO_SUSPEND = 600" t={s.wh === "running" ? "blue" : undefined}
                         badges={[{ label: "AUTO_RESUME = TRUE" }]}
                         status={{ label: s.wh === "running" && s.idle ? "running, idle" : s.wh, tone: s.wh === "running" ? (s.idle ? "yellow" : "green") : "overlay" }} />,
    },
    dash: {
      role: "consumer",
      at: [8.8, 0.2, 3.2, 2.4],
      view: (s) => <Node icon={LayoutDashboard} title="Dashboard" sub="uses REPORT_WH" status={s.answered ? { label: `${s.answered} answered`, tone: "green" } : undefined} />,
    },
    tl: {
      role: "aside",
      at: [0, 3.4, 12, 2.8],
      view: (s) => <Timeline title="Warehouse state (illustrative seconds)" span={900} unit="s" cursor={s.now} ticks={s.ticks} bands={s.bands} />,
    },
  },
  wires: [
    { from: "table", to: "wh" },
    { from: "wh", to: "dash" },
  ],
  beats: [
    {
      id: "resume",
      label: "Auto-resume",
      caption: "A query submitted to the suspended warehouse resumes it automatically, and the query runs.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["table", "wh", "dash"]; });
        send("dash", "wh", "SELECT", { request: true, ms: 600, arrive: (s) => { s.wh = "running"; s.ticks = [{ at: 0, label: "query" }]; s.nods = ["wh"]; } });
        send("table", "wh", "data", { ms: 550 });
        send("wh", "dash", "rows", { ms: 550, tone: "green", arrive: (s) => { s.answered = 1; s.now = 20; s.bands = [{ from: 0, to: 20, label: "running", tone: "green" }]; } });
      },
    },
    {
      id: "idle",
      label: "Inactive",
      caption: "With no further queries, the warehouse keeps running, and billing, while the inactivity period counts down.",
      run: ({ step }) => {
        step(500, (s) => { s.idle = true; s.focus = ["wh", "tl"]; });
        step(1000, (s) => { s.now = 600; s.bands = [{ from: 0, to: 20, label: "running", tone: "green" }, { from: 20, to: 600, label: "inactive, still billed", tone: "yellow" }]; });
      },
    },
    {
      id: "suspend",
      label: "Auto-suspend",
      caption: "After 600 seconds of inactivity the warehouse suspends itself and stops consuming credits.",
      run: ({ step }) => {
        step(900, (s) => {
          s.wh = "suspended"; s.idle = false; s.now = 640;
          s.bands = [...s.bands.slice(0, 2), { from: 620, to: 840, label: "suspended", tone: "overlay" }];
          s.ticks = [...s.ticks, { at: 620, label: "suspend", tone: "peach" }]; s.nods = ["wh"];
        });
      },
    },
    {
      id: "next",
      label: "Next query",
      caption: "The next query resumes the warehouse again, which starts a new 60-second minimum.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["table", "wh", "dash"]; });
        send("dash", "wh", "SELECT", { request: true, ms: 600, arrive: (s) => { s.wh = "running"; s.now = 840; s.ticks = [...s.ticks, { at: 840, label: "resume", tone: "green" }]; } });
        send("table", "wh", "data", { ms: 550 });
        send("wh", "dash", "rows", { ms: 550, tone: "green", arrive: (s) => { s.answered = 2; s.now = 900; s.bands = [...s.bands, { from: 840, to: 900, label: "min 60 s", tone: "green" }]; s.nods = ["dash"]; } });
      },
    },
  ],
});
