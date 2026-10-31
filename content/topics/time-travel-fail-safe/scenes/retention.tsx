import { Callout, Timeline } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// What happens to one changed row in a permanent table, in days after the
// change: Time Travel for the retention period, then a fixed 7-day Fail-safe
// period, with storage charged throughout. The knob sets
// DATA_RETENTION_TIME_IN_DAYS on Enterprise Edition (0 to 90).

type Phase = "standard" | "enterprise" | "failsafe" | "storage";
type S = Base & { phase: Phase; days: number; span: number };

const FS = 7;

const bands = (tt: number, s: S, lit: boolean) => [
  ...(tt > 0 ? [{ from: 0, to: tt, label: tt * 8 < s.span ? "" : `Time Travel ${tt} d`, tone: (lit ? "blue" : "overlay") as "blue" | "overlay" }] : []),
  { from: tt, to: tt + FS, label: "Fail-safe 7 d", tone: (s.phase === "failsafe" ? "mauve" : "overlay") as "mauve" | "overlay" },
];

export default defineScene<S>({
  id: "tr-retention",
  title: "Retention periods and Fail-safe",
  seed: 303,
  layout: "aside-only",
  grid: { cols: 12, rows: 6.4 },
  knobs: [{ id: "days", label: "DATA_RETENTION_TIME_IN_DAYS", min: 0, max: 90, step: 1, value: 30, format: (v) => `${v} d` }],
  init: (k) => ({ phase: "standard", days: k.days, span: Math.max(12, Math.ceil((k.days + FS) * 1.25)) }),
  actors: {
    std: {
      role: "aside",
      at: [0, 0, 12, 1.7],
      view: (s) => <Timeline title="Standard Edition · permanent table · Time Travel 1 d" span={s.span} unit="days" ticks={[{ at: 0, label: "row changed", tone: "peach" }]} bands={bands(1, s, s.phase === "standard")} />,
    },
    ent: {
      role: "aside",
      at: [0, 2.0, 12, 1.7],
      when: (s) => s.phase !== "standard",
      view: (s) => <Timeline title={`Enterprise Edition · DATA_RETENTION_TIME_IN_DAYS = ${s.days}`} span={s.span} unit="days" ticks={[{ at: 0, label: "row changed", tone: "peach" }]} bands={bands(s.days, s, s.phase === "enterprise")} />,
    },
    note: {
      role: "aside",
      at: [0, 4.1, 12, 2.0],
      view: (s) =>
        s.phase === "failsafe" ? (
          <Callout title="Fail-safe" t="mauve">Not configurable · not for querying · recovery only by Snowflake, through a support case, on a best-effort basis</Callout>
        ) : s.phase === "storage" ? (
          <Callout title="Storage is charged in every state" t="peach">Active data · Time Travel bytes · Fail-safe bytes, until the data leaves Fail-safe</Callout>
        ) : (
          <Callout title="During Time Travel" t="blue">SELECT … AT | BEFORE · CREATE … CLONE … AT | BEFORE · UNDROP</Callout>
        ),
    },
  },
  beats: [
    {
      id: "standard",
      label: "Default: 1 day",
      caption: "With the standard 1-day retention period, a changed row stays in Time Travel for a day and then moves to Fail-safe for 7 days.",
      run: ({ step }) => {
        step(900, (s) => { s.focus = ["std", "note"]; });
      },
    },
    {
      id: "enterprise",
      label: "Longer retention",
      caption: "On Enterprise Edition, a permanent table's retention period can be set anywhere from 0 to 90 days.",
      run: ({ step }) => {
        step(900, (s) => { s.phase = "enterprise"; s.focus = ["ent"]; s.nods = ["ent"]; });
      },
    },
    {
      id: "failsafe",
      label: "Fail-safe",
      caption: "Fail-safe follows Time Travel for a fixed 7 days, during which only Snowflake can recover the data.",
      run: ({ step }) => {
        step(900, (s) => { s.phase = "failsafe"; s.focus = ["std", "ent", "note"]; });
      },
    },
    {
      id: "storage",
      label: "Storage",
      caption: "The changed data is charged as storage until it leaves Fail-safe.",
      run: ({ step }) => {
        step(900, (s) => { s.phase = "storage"; s.focus = []; });
      },
    },
  ],
});
