import { Callout, Checklist, Timeline } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// AUTO_SUSPEND against three query patterns over an hour. Running time is
// billed; the cache only helps if it survives until the next query. Timings
// are illustrative.

type Mode = "steady" | "sparse" | "churn" | "guide";
type S = Base & { mode: Mode };

type Band = { from: number; to: number; label: string; tone?: "green" | "teal" | "peach" | "yellow" | "blue" | "overlay"; lane?: number };
const PATTERNS: Record<Exclude<Mode, "guide">, { title: string; q: number[]; bands: Band[]; note: [string, string] }> = {
  steady: {
    title: "BI queries every 4–5 min · AUTO_SUSPEND 10 min",
    q: [0, 4, 9, 13, 18, 22, 27, 31, 36, 40],
    bands: [{ from: 0, to: 50, label: "running", tone: "blue" }, { from: 0, to: 50, label: "cache kept between queries", tone: "teal", lane: 1 }],
    note: ["The cache survives", "The warehouse stays running through the short gaps, so each query can use the cache the previous ones built."],
  },
  sparse: {
    title: "A query every 30 min · AUTO_SUSPEND 10 min",
    q: [0, 30],
    bands: [{ from: 0, to: 10, label: "running", tone: "peach" }, { from: 30, to: 40, label: "running", tone: "peach" },
      { from: 0, to: 10, label: "cache", tone: "teal", lane: 1 }, { from: 30, to: 40, label: "cache", tone: "teal", lane: 1 }],
    note: ["Idle credits, no cache benefit", "The warehouse consumes credits while idle, and the cache is dropped before the next query arrives."],
  },
  churn: {
    title: "Gaps of 2–3 min · AUTO_SUSPEND 1 min",
    q: [0, 3, 5, 8, 11, 13, 16, 19, 21, 24],
    bands: [0, 3, 5, 8, 11, 13, 16, 19, 21, 24].map((a) => ({ from: a, to: a + 1.2, label: "", tone: "yellow" as const })),
    note: ["Suspending and resuming continually", "Each resume is billed for the minimum credit usage of 60 seconds, and the cache never lasts."],
  },
};

export default defineScene<S>({
  id: "cc-suspend",
  title: "AUTO_SUSPEND: credits against a warm cache",
  seed: 504,
  layout: "aside-only",
  grid: { cols: 12, rows: 7.0 },
  init: () => ({ mode: "steady" }),
  actors: {
    time: {
      role: "aside",
      at: [0, 0, 7.6, 3.0],
      view: (s) => {
        const p = PATTERNS[s.mode === "guide" ? "steady" : s.mode];
        return <Timeline title={p.title} span={60} unit="min" ticks={p.q.map((a, i) => ({ at: a, label: i === 0 ? "query" : "", tone: "blue" as const }))} bands={p.bands} />;
      },
    },
    note: {
      role: "aside",
      at: [0, 3.5, 7.6, 2.5],
      when: (s) => s.mode !== "guide",
      view: (s) => { const n = PATTERNS[s.mode === "guide" ? "steady" : s.mode].note; return <Callout title={n[0]} t={s.mode === "steady" ? "green" : "yellow"}>{n[1]}</Callout>; },
    },
    guide: {
      role: "aside",
      at: [8.1, 0, 3.9, 6.8],
      when: (s) => s.mode === "guide",
      view: () => (
        <Checklist title="Recommended AUTO_SUSPEND" sub="from the documentation" items={[
          { id: "t", mark: "now", label: "tasks: immediate suspension" },
          { id: "d", mark: "~5 min", label: "DevOps, data science: ad-hoc queries" },
          { id: "b", mark: "≥10 min", label: "BI and SELECT: keep the cache" },
          { id: "m", mark: "match", label: "match your workload gaps" },
        ]} />
      ),
    },
  },
  wires: [],
  beats: [
    { id: "steady", label: "Frequent queries", caption: "With queries every few minutes and a 10-minute AUTO_SUSPEND, the warehouse keeps running and its cache stays warm.",
      run: ({ step }) => { step(900, (s) => { s.mode = "steady"; s.focus = ["time", "note"]; }); } },
    { id: "sparse", label: "Long gaps", caption: "With a query every 30 minutes, a 10-minute AUTO_SUSPEND bills idle time and still loses the cache before the next query.",
      run: ({ step }) => { step(900, (s) => { s.mode = "sparse"; s.focus = ["time", "note"]; }); } },
    { id: "churn", label: "Too short", caption: "With 2–3 minute gaps and a 1-minute AUTO_SUSPEND, the warehouse suspends and resumes continually.",
      run: ({ step }) => { step(900, (s) => { s.mode = "churn"; s.focus = ["time", "note"]; }); } },
    { id: "guide", label: "Guidelines", caption: "The documentation's guidelines tie the setting to the workload: immediate for tasks, about 5 minutes for ad-hoc work, at least 10 for BI.",
      run: ({ step }) => { step(900, (s) => { s.mode = "guide"; s.focus = []; }); } },
  ],
});
