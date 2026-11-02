import { CalendarClock, Database, Users } from "lucide-react";
import { Clusters, Node, Timeline } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// Tasks raise MIN_CLUSTER_COUNT before the business day and lower it after,
// so clusters are already warm when the ramp arrives. MAX_CLUSTER_COUNT stays
// above the scheduled minimum as headroom for unexpected spikes.

type S = Base & { hour: number; min: number; running: number; load: number; task: "" | "out" | "in"; spike: boolean };

const MAX = 8;
const BANDS = [{ from: 8, to: 20, label: "business hours", tone: "blue" as const }];

export default defineScene<S>({
  id: "cs-scheduled",
  title: "Scheduled scaling for a daily peak",
  seed: 83,
  grid: { cols: 12, rows: 7.4 },
  init: () => ({ hour: 6, min: 2, running: 2, load: 0.2, task: "", spike: false }),
  actors: {
    table: { role: "source", at: [0, 0.2, 2.6, 2.1], view: () => <Node icon={Database} title="ACTIVITY" sub="interactive table" /> },
    task: {
      role: "aside",
      at: [0, 2.7, 2.6, 2.4],
      view: (s) => <Node icon={CalendarClock} title="Scaling tasks" sub={s.task === "out" ? "08:11 · MIN = 6" : s.task === "in" ? "20:02 · MIN = 2" : "CRON schedules"}
                         status={s.task ? { label: "ran", tone: "green" } : undefined} />,
    },
    users: {
      role: "consumer",
      at: [9.4, 0.3, 2.6, 2.2],
      view: (s) => <Node icon={Users} title="Users" sub={s.spike ? "unexpected spike" : s.hour >= 8 && s.hour < 20 ? "business day" : "overnight"}
                         meter={{ value: s.load, tone: s.spike ? "red" : undefined }} />,
    },
    wh: {
      role: "flow",
      at: [3.2, 0.2, 5.6, 4.9],
      view: (s) => <Clusters title="Interactive WH" sub={`MIN_CLUSTER_COUNT = ${s.min} · MAX_CLUSTER_COUNT = ${MAX}`} min={s.min} max={MAX} running={s.running} load={s.load} />,
    },
    tl: {
      role: "aside",
      at: [0, 5.4, 12, 2.0],
      view: (s) => <Timeline title="Day (UTC)" span={24} unit="h" bands={BANDS} cursor={s.hour}
                             ticks={[{ at: 8.2, label: "scale out", tone: "green" as const }, { at: 20, label: "scale in", tone: "yellow" as const }].filter((k) => k.at <= s.hour)} />,
    },
  },
  wires: [{ from: "task", to: "wh", dashed: true }, { from: "table", to: "wh" }, { from: "wh", to: "users" }],
  beats: [
    {
      id: "night",
      label: "Overnight",
      caption: "Overnight the warehouse runs two clusters for a small base load.",
      run: ({ step }) => { step(900, (s) => { s.focus = ["wh", "users"]; }); },
    },
    {
      id: "out",
      label: "Scale out early",
      caption: "A scheduled task raises MIN_CLUSTER_COUNT before the morning ramp, so six clusters are running and warm.",
      run: ({ send, step }) => {
        step(500, (s) => { s.hour = 8.2; s.focus = ["task", "wh", "tl"]; });
        send("task", "wh", "MIN = 6", { tone: "green", arrive: (s) => { s.task = "out"; s.min = 6; } });
        for (let r = 3; r <= 6; r++) step(350, (s) => { s.running = r; s.nods = ["wh"]; });
      },
    },
    {
      id: "peak",
      label: "Business hours",
      caption: "When users arrive, the load is spread across clusters that are already running.",
      run: ({ send, step }) => {
        send("users", "wh", "ramp", { request: true, arrive: (s) => { s.hour = 10; s.load = 0.6; s.focus = ["users", "wh"]; } });
        step(800, (s) => { s.hour = 12; s.load = 0.7; });
      },
    },
    {
      id: "spike",
      label: "Headroom",
      caption: "An unplanned spike is absorbed by auto-scaling into the clusters between the minimum and MAX_CLUSTER_COUNT.",
      run: ({ send, step }) => {
        send("users", "wh", "spike", { request: true, tone: "red", arrive: (s) => { s.hour = 14; s.spike = true; s.load = 0.9; s.focus = ["users", "wh"]; } });
        step(500, (s) => { s.running = 7; s.load = 0.8; s.nods = ["wh"]; });
        step(600, (s) => { s.running = 8; s.load = 0.7; s.nods = ["wh"]; });
        step(800, (s) => { s.hour = 17; s.spike = false; s.load = 0.6; s.running = 6; });
      },
    },
    {
      id: "in",
      label: "Scale in",
      caption: "In the evening a second task lowers MIN_CLUSTER_COUNT, and the warehouse returns to two clusters.",
      run: ({ send, step }) => {
        step(500, (s) => { s.hour = 20; s.load = 0.25; s.focus = ["task", "wh", "tl"]; });
        send("task", "wh", "MIN = 2", { tone: "yellow", arrive: (s) => { s.task = "in"; s.min = 2; } });
        for (let r = 5; r >= 2; r--) step(350, (s) => { s.running = r; });
        step(600, (s) => { s.hour = 23; s.focus = []; });
      },
    },
  ],
});
