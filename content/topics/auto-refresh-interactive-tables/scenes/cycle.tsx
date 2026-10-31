import { Database, Gauge, Users, Warehouse, Zap } from "lucide-react";
import { Node, Timeline } from "@/components/actors";
import { defineScene, type Base, type Tone } from "@/lib/engine/scene";

// The refresh cycle on a time axis. DML lands on the source; the maintenance
// warehouse refreshes the interactive table often enough that its data is no
// older than the target lag. The first refresh can run on a separate,
// larger INITIALIZATION_WAREHOUSE. Timings are illustrative.

type Tick = { at: number; label: string; tone?: Tone };
type S = Base & {
  lag: number; now: number; ticks: Tick[]; pending: number[]; asOf?: number;
  run?: "init" | "maint"; changes: number; band?: { from: number; to: number };
};

const SPAN = 320;

function refresh(s: S, at: number, label = "", tone: Tone = "green") {
  s.now = at;
  s.ticks.push({ at, label, tone });
  s.pending = [];
  s.asOf = at;
  s.band = undefined;
}

export default defineScene<S>({
  id: "ar-cycle",
  title: "Refreshes within the target lag",
  seed: 42,
  grid: { cols: 12, rows: 6.4 },
  knobs: [{ id: "lag", label: "TARGET_LAG", min: 60, max: 180, step: 30, value: 60, format: (v) => `${v} s` }],
  init: (k) => ({ lag: k.lag, now: 0, ticks: [], pending: [], changes: 0 }),
  actors: {
    src: {
      role: "source",
      at: [0, 1.2, 2.2, 2.2],
      view: (s) => <Node icon={Database} title="ORDERS" sub="source table" t={s.pending.length ? "blue" : undefined}
                         status={s.pending.length ? { label: `${s.pending.length} pending changes`, tone: "blue" } : { label: "no pending changes", tone: "overlay" }} />,
    },
    init: {
      role: "flow",
      at: [2.8, 0, 3.2, 1.9],
      view: (s) => <Node icon={Gauge} title="XL_INITIAL_WH" sub="INITIALIZATION_WAREHOUSE" t={s.run === "init" ? "mauve" : undefined}
                         status={s.run === "init" ? { label: "initial refresh", tone: "mauve" } : undefined} />,
    },
    maint: {
      role: "flow",
      at: [2.8, 2.5, 3.2, 1.9],
      view: (s) => <Node icon={Warehouse} title="S_MAINTENANCE_WH" sub="WAREHOUSE (standard)" t={s.run === "maint" ? "green" : undefined}
                         status={s.run === "maint" ? { label: "refreshing", tone: "green" } : undefined} />,
    },
    it: {
      role: "flow",
      at: [6.6, 1.2, 2.6, 2.2],
      view: (s) => (
        <Node icon={Zap} title="ORDERS_IT" sub={`TARGET_LAG = '${s.lag} seconds'`} badges={[{ label: "Interactive" }]}
              status={s.asOf === undefined ? { label: "not yet populated", tone: "overlay" } : s.pending.length ? { label: `as of ${s.asOf} s · behind`, tone: "yellow" } : { label: `as of ${s.asOf} s · current`, tone: "green" }} />
      ),
    },
    tl: {
      role: "aside",
      at: [0, 4.7, 12, 1.6],
      view: (s) => (
        <Timeline title="Changes (blue) and refreshes (green)" span={SPAN} unit="s" cursor={s.now} ticks={s.ticks}
                  bands={s.band ? [{ from: s.band.from, to: s.band.to, label: "target lag", tone: "yellow" }] : []} />
      ),
    },
    app: { role: "consumer", at: [9.8, 1.2, 2.2, 2.2], view: () => <Node icon={Users} title="Queries" sub="dashboards, APIs" /> },
  },
  wires: [
    { from: "src", to: "init", dashed: true },
    { from: "src", to: "maint" },
    { from: "init", to: "it", dashed: true },
    { from: "maint", to: "it" },
    { from: "it", to: "app" },
  ],
  beats: [
    {
      id: "init",
      label: "Initial refresh",
      caption: "The initial refresh runs on the larger initialization warehouse and populates the interactive table.",
      run: ({ step, send }) => {
        step(500, (s) => { s.focus = ["src", "init", "it", "tl"]; });
        send("src", "init", "all rows", { ms: 800, tone: "mauve", arrive: (s) => { s.run = "init"; s.now = 6; } });
        send("init", "it", "load", { ms: 800, tone: "mauve", arrive: (s) => { s.run = undefined; refresh(s, 10, "initial", "mauve"); s.nods = ["it"]; } });
      },
    },
    {
      id: "dml",
      label: "DML on the source",
      caption: "Inserts and updates land on the source table, and the interactive table falls behind.",
      run: ({ step }) => {
        step(400, (s) => { s.focus = ["src", "it", "tl"]; });
        for (const at of [22, 34, 47]) {
          step(550, (s) => {
            s.now = at; s.pending.push(at); s.changes++;
            s.ticks.push({ at, label: at === 22 ? "dml" : "", tone: "blue" });
            s.band = { from: s.pending[0], to: s.pending[0] + s.lag };
            s.nods = ["src"];
          });
        }
      },
    },
    {
      id: "refresh",
      label: "Maintenance refresh",
      caption: "The maintenance warehouse refreshes the table before the oldest change is older than the target lag.",
      run: ({ step, send, s: start }) => {
        const at = Math.round(start.pending[0] + start.lag * 0.75);
        step(400, (s) => { s.focus = ["src", "maint", "it", "tl"]; });
        step(700, (s) => { s.now = at - 4; });
        send("src", "maint", "changes", { ms: 700, arrive: (s) => { s.run = "maint"; } });
        send("maint", "it", "refresh", { ms: 700, tone: "green", arrive: (s) => { s.run = undefined; refresh(s, at, "refresh"); s.nods = ["it"]; } });
      },
    },
    {
      id: "steady",
      label: "Steady state",
      caption: "Changes keep arriving, and each one is reflected within one target lag.",
      run: ({ step, rng, s: start }) => {
        step(300, (s) => { s.focus = ["src", "maint", "it", "tl"]; });
        let t = start.now;
        let pending: number[] = [];
        while (t < 290) {
          t += rng.int(12, 26);
          if (pending.length && t >= pending[0] + start.lag * 0.75) {
            const at = Math.min(Math.round(pending[0] + start.lag * 0.75), SPAN);
            pending = [];
            step(450, (s) => { s.run = "maint"; s.now = at; });
            step(350, (s) => { s.run = undefined; refresh(s, at); s.nods = ["it"]; });
            continue;
          }
          if (t > 290) break;
          const at = t;
          pending.push(at);
          step(320, (s) => { s.now = at; s.pending.push(at); s.changes++; s.ticks.push({ at, label: "", tone: "blue" }); s.band = { from: s.pending[0], to: s.pending[0] + s.lag }; });
        }
      },
    },
    {
      id: "manual",
      label: "Manual refresh",
      caption: "ALTER INTERACTIVE TABLE … REFRESH triggers a refresh outside the schedule.",
      run: ({ step, send, s: start }) => {
        const at = Math.min(start.now + 4, SPAN);
        step(400, (s) => { s.focus = ["maint", "it", "tl"]; });
        send("maint", "it", "REFRESH", { ms: 800, tone: "peach", arrive: (s) => { refresh(s, at, "manual", "peach"); s.nods = ["it"]; } });
        step(600, (s) => { s.focus = []; });
      },
    },
  ],
});
