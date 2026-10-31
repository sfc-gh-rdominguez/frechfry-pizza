import { User } from "lucide-react";
import { Callout, Node } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";
import { depthAt, RangeBars, type Range } from "./ranges";

// Five micro-partitions holding values A to Z, after the conceptual diagram in
// the docs. As overlap decreases, so does depth, until no ranges overlap (a
// constant state). The probe is a query filtering on one value; the number of
// micro-partitions it must scan is the depth at that value. Illustrative.

type Stage = 0 | 1 | 2 | 3;
type S = Base & { stage: Stage; asked: boolean };

const STAGES: [number, number][][] = [
  [[0, 25], [0, 25], [0, 25], [0, 25], [0, 25]],
  [[0, 12], [3, 18], [8, 25], [0, 25], [10, 25]],
  [[0, 7], [5, 12], [10, 17], [15, 22], [20, 25]],
  [[0, 4], [5, 9], [10, 14], [15, 19], [20, 25]],
];
const PROBE = 12; // 'M'
const ranges = (s: S): Range[] => STAGES[s.stage].map(([from, to], i) => ({ id: `p${i}`, from, to, tone: s.asked && from <= PROBE && PROBE <= to ? "peach" : s.stage === 3 ? "green" : "sky" }));
const SUB = ["every range overlaps", "fewer overlaps", "little overlap", "no overlap: constant state"];

export default defineScene<S>({
  id: "cl-depth",
  title: "Overlap and clustering depth",
  seed: 401,
  grid: { cols: 12, rows: 6.6 },
  init: () => ({ stage: 0, asked: false }),
  actors: {
    table: {
      role: "source",
      at: [0, 0, 6.2, 4.0],
      view: (s) => <RangeBars title="EVENTS" sub={`5 micro-partitions · ${SUB[s.stage]}`} ranges={ranges(s)} probe={s.asked ? PROBE : undefined} />,
    },
    user: {
      role: "consumer",
      at: [8.6, 0.6, 3.4, 2.8],
      view: (s) => (
        <Node icon={User} title="Analyst" sub="WHERE code = 'M'"
              status={s.asked ? { label: `scans ${depthAt(ranges(s), PROBE)} of 5`, tone: depthAt(ranges(s), PROBE) > 2 ? "yellow" : "green" } : undefined} />
      ),
    },
    note: {
      role: "aside",
      at: [0, 4.6, 12, 1.8],
      view: (s) => (
        <Callout title={`Depth at 'M': ${depthAt(ranges(s), PROBE)}`} t={s.stage === 3 ? "green" : "overlay"}>
          The overlap depth at a value is the number of micro-partitions whose range contains it; the clustering depth is the average for the table.
        </Callout>
      ),
    },
  },
  wires: [{ from: "table", to: "user" }],
  beats: [
    {
      id: "overlap",
      label: "Full overlap",
      caption: "Every micro-partition holds values from A to Z, so a filter on any one value has to scan all five.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["user", "table"]; });
        send("user", "table", "code = 'M'", { request: true, ms: 650, arrive: (s) => { s.asked = true; s.shakes = ["table"]; } });
      },
    },
    {
      id: "fewer",
      label: "Fewer overlaps",
      caption: "As ranges narrow, fewer micro-partitions overlap at each value and the depth falls.",
      run: ({ step }) => {
        step(900, (s) => { s.stage = 1; s.focus = ["table", "note"]; });
        step(700, (s) => { s.stage = 2; s.nods = ["user"]; });
      },
    },
    {
      id: "constant",
      label: "Constant state",
      caption: "With no overlapping ranges the micro-partitions are in a constant state and the filter scans one of five.",
      run: ({ step }) => {
        step(900, (s) => { s.stage = 3; s.focus = ["table", "user"]; s.nods = ["table"]; });
      },
    },
    {
      id: "measure",
      label: "A measure, not a goal",
      caption: "A smaller average depth means a better-clustered table; query performance remains the real test.",
      run: ({ step }) => {
        step(900, (s) => { s.focus = ["note"]; });
        step(400, (s) => { s.focus = []; });
      },
    },
  ],
});
