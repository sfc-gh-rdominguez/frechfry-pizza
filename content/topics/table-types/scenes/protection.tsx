import { Callout, Timeline } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// Days of historical data kept after a change, by table type, with a 1-day
// retention period: permanent tables add 7 days of Fail-safe; transient and
// temporary tables have none, and a temporary table's Time Travel ends when
// the table is dropped or its session ends.

type Phase = "permanent" | "transient" | "temporary" | "cost";
type S = Base & { phase: Phase };
const order: Phase[] = ["permanent", "transient", "temporary", "cost"];
const shown = (s: S, p: Phase) => order.indexOf(s.phase) >= order.indexOf(p);

const ticks = [{ at: 0, label: "row changed", tone: "peach" as const }];

export default defineScene<S>({
  id: "ty-protection",
  title: "Time Travel and Fail-safe by table type",
  seed: 502,
  layout: "aside-only",
  grid: { cols: 12, rows: 7.8 },
  init: () => ({ phase: "permanent" }),
  actors: {
    perm: {
      role: "aside",
      at: [0, 0, 12, 2.05],
      view: () => <Timeline title="Permanent · 1 day here, up to 90 on Enterprise" span={10} unit="days" ticks={ticks}
                            bands={[{ from: 0, to: 1, label: "TT", tone: "blue" }, { from: 1, to: 8, label: "Fail-safe 7 days", tone: "mauve" }]} />,
    },
    trans: {
      role: "aside",
      at: [0, 2.1, 12, 2.05],
      when: (s) => shown(s, "transient"),
      view: () => <Timeline title="Transient · 0 or 1 day, no Fail-safe" span={10} unit="days" ticks={ticks} bands={[{ from: 0, to: 1, label: "TT", tone: "blue" }]} />,
    },
    temp: {
      role: "aside",
      at: [0, 4.2, 12, 2.05],
      when: (s) => shown(s, "temporary"),
      view: () => <Timeline title="Temporary · 0 or 1 day, ends with the session" span={10} unit="days" ticks={[...ticks, { at: 0.6, label: "session ends", tone: "red" }]}
                            bands={[{ from: 0, to: 0.6, label: "TT", tone: "blue" }]} />,
    },
    cost: {
      role: "aside",
      at: [0, 6.3, 12, 1.5],
      when: (s) => s.phase === "cost",
      view: () => <Callout title="Most days of historical data kept" t="peach">permanent: 8 on Standard, 97 on Enterprise · transient: 1 · temporary: 1</Callout>,
    },
  },
  beats: [
    { id: "permanent", label: "Permanent", caption: "A permanent table keeps changed data in Time Travel for its retention period and then in Fail-safe for 7 days.", run: ({ step }) => { step(900, (s) => { s.focus = ["perm"]; }); } },
    { id: "transient", label: "Transient", caption: "A transient table has a retention period of 0 or 1 day and no Fail-safe.", run: ({ step }) => { step(900, (s) => { s.phase = "transient"; s.focus = ["trans"]; }); } },
    { id: "temporary", label: "Temporary", caption: "A temporary table also has no Fail-safe, and its Time Travel ends as soon as the table is dropped or the session ends.", run: ({ step }) => { step(900, (s) => { s.phase = "temporary"; s.focus = ["temp"]; }); } },
    { id: "cost", label: "Storage", caption: "Transient and temporary tables keep at most 1 day of historical data, against up to 97 for a permanent table.", run: ({ step }) => { step(900, (s) => { s.phase = "cost"; s.focus = []; }); } },
  ],
});
