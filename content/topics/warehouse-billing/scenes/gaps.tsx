import { Receipt, RotateCcw } from "lucide-react";
import { Node, Timeline } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// The same query pattern (a 10-second query every 120 seconds) under two
// AUTO_SUSPEND settings, stacked. Short settings suspend and resume in every
// gap, each resume billing at least 60 s; long ones bill the idle gaps.
// All figures are illustrative and ignore the ~30 s suspend poll.

const ARRIVALS = [0, 120, 240, 360];
const RUN = 10;

type Band = { from: number; to: number; label: string; tone: "green" | "peach" | "yellow"; lane: number };
type Lane = { shown: boolean; bands: Band[]; resumes: number; billed: number };
type S = Base & { a: Lane; b: Lane; pattern: boolean };

const empty = (): Lane => ({ shown: false, bands: [], resumes: 0, billed: 0 });
const ticks = (s: S) => (s.pattern ? ARRIVALS.map((at) => ({ at, label: "query" })) : []);

// AUTO_SUSPEND = 30: each query runs 10 s, idles 30 s, suspends; 60 s minimum applies.
const short = (): Lane => ({
  shown: true,
  bands: ARRIVALS.flatMap((t) => [{ from: t, to: t + RUN, label: "run", tone: "green" as const, lane: 0 }, { from: t, to: t + 60, label: "min 60 s", tone: "peach" as const, lane: 1 }]),
  resumes: ARRIVALS.length,
  billed: ARRIVALS.length * Math.max(60, RUN + 30),
});
// AUTO_SUSPEND = 180: stays up through every gap, suspends 180 s after the last query.
const long = (): Lane => {
  const end = ARRIVALS[ARRIVALS.length - 1] + RUN + 180;
  return { shown: true, bands: [...ARRIVALS.map((t) => ({ from: t, to: t + RUN, label: "run", tone: "green" as const, lane: 0 })), { from: 0, to: end, label: "running through gaps", tone: "yellow" as const, lane: 1 }], resumes: 1, billed: end };
};

const counter = (title: string, l: Lane) => (
  <Node icon={l.resumes > 1 ? RotateCcw : Receipt} title={title} sub={l.shown ? `${l.resumes} resume${l.resumes > 1 ? "s" : ""}` : "not run yet"}
        status={l.shown ? { label: `${l.billed} s billed`, tone: "peach" } : undefined} badges={l.shown ? [{ label: l.resumes > 1 ? "cold each time" : "cache kept", tone: l.resumes > 1 ? "red" : "green" }] : []} />
);

export default defineScene<S>({
  id: "wb-gaps",
  title: "Suspend settings against gaps between queries",
  seed: 313,
  grid: { cols: 12, rows: 6.6 },
  // Two timelines and their counters; nothing produces or consumes data here.
  layout: "aside-only",
  init: () => ({ a: empty(), b: empty(), pattern: false }),
  actors: {
    ta: { role: "aside", at: [0, 0, 8.6, 3.0], view: (s) => <Timeline title="AUTO_SUSPEND = 30 (seconds)" span={600} unit="s" ticks={ticks(s)} bands={s.a.bands} /> },
    ca: { role: "aside", at: [9.2, 0, 2.8, 3.0], view: (s) => counter("Short", s.a) },
    tb: { role: "aside", at: [0, 3.6, 8.6, 3.0], view: (s) => <Timeline title="AUTO_SUSPEND = 180 (seconds)" span={600} unit="s" ticks={ticks(s)} bands={s.b.bands} t="teal" /> },
    cb: { role: "aside", at: [9.2, 3.6, 2.8, 3.0], view: (s) => counter("Longer", s.b) },
  },
  wires: [],
  beats: [
    {
      id: "pattern",
      label: "The workload",
      caption: "The same short query arrives every two minutes in both cases.",
      run: ({ step }) => { step(900, (s) => { s.pattern = true; s.focus = ["ta", "tb"]; }); },
    },
    {
      id: "short",
      label: "Short setting",
      caption: "With a suspend setting shorter than the gaps, the warehouse suspends and resumes for every query, each resume billing at least 60 seconds.",
      run: ({ step }) => { step(1000, (s) => { s.a = short(); s.focus = ["ta", "ca"]; s.nods = ["ca"]; }); },
    },
    {
      id: "long",
      label: "Longer setting",
      caption: "With a setting longer than the gaps, the warehouse resumes once and is billed for the idle time between queries.",
      run: ({ step }) => { step(1000, (s) => { s.b = long(); s.focus = ["tb", "cb"]; s.nods = ["cb"]; }); },
    },
    {
      id: "match",
      label: "Match the gaps",
      caption: "Neither setting is right in general; the documentation recommends matching AUTO_SUSPEND to the gaps in the workload.",
      run: ({ step }) => { step(900, (s) => { s.focus = []; }); },
    },
  ],
});
