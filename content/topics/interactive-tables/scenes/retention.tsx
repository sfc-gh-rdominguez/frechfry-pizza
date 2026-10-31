import { Archive, CalendarClock, ShieldAlert } from "lucide-react";
import { Callout, Node, Partitions } from "@/components/actors";
import type { CellState } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// A storage lifecycle policy attached to a static interactive table. It runs
// daily, archives rows that match its expression, and later expires them.

type Cell = { id: string; state: CellState; label: string; age: number };
type S = Base & { cells: Cell[]; attached: boolean; runs: number; archived: number; expired: number; caveat: boolean };

const MONTHS = 18;
const fresh = (): Cell[] => Array.from({ length: MONTHS }, (_, i) => ({ id: `m${i}`, state: "idle", label: `${MONTHS - i}mo`, age: MONTHS - i }));

export default defineScene<S>({
  id: "it-retention",
  title: "Retention with a storage lifecycle policy",
  seed: 24,
  grid: { cols: 12, rows: 6 },
  init: () => ({ cells: fresh(), attached: false, runs: 0, archived: 0, expired: 0, caveat: false }),
  actors: {
    policy: {
      role: "aside",
      at: [0, 3.7, 5.8, 2.2],
      view: (s) => (
        <Node icon={CalendarClock} title="Lifecycle policy" sub="archive rows older than 12 months" t={s.attached ? "mauve" : undefined}
              status={s.attached ? { label: `runs daily · ${s.runs} run${s.runs === 1 ? "" : "s"}`, tone: "mauve" } : { label: "not attached", tone: "overlay" }} />
      ),
    },
    table: {
      role: "source",
      at: [0, 0.2, 7.0, 3.2],
      view: (s) => (
        <Partitions title="ORDERS" sub="static interactive table, rows by age" cols={9} badges={[{ label: "Interactive" }]}
                    cells={s.cells.map(({ id, state, label }) => ({ id, state, label }))}
                    footer={`${s.cells.filter((c) => c.state !== "cold").length} months in table · ${s.archived} archived · ${s.expired} expired`} />
      ),
    },
    archive: {
      role: "flow",
      at: [7.8, 0.2, 4.2, 2.4],
      when: (s) => s.archived > 0 || s.expired > 0,
      view: (s) => <Node icon={Archive} title="Archive tier" sub="COOL or COLD storage" t="sky" badges={[{ label: `${s.archived} archived`, tone: "sky" }]} />,
    },
    caveat: {
      role: "aside",
      at: [6.2, 3.7, 5.8, 2.2],
      when: (s) => s.caveat,
      view: () => (
        <Callout icon={ShieldAlert} title="Static tables only" t="yellow">
          Policies apply to interactive tables that do not auto-refresh.
        </Callout>
      ),
    },
  },
  wires: [
    { from: "policy", to: "table", dashed: true, when: (s) => s.attached },
    { from: "table", to: "archive", when: (s) => s.archived > 0 || s.expired > 0 },
  ],
  beats: [
    {
      id: "attach",
      label: "Attach a policy",
      caption: "A storage lifecycle policy is attached to the table with ALTER TABLE.",
      run: ({ send, step }) => {
        step(400, (s) => { s.focus = ["policy", "table"]; });
        step(500, (s) => { s.attached = true; });
        send("policy", "table", "ADD POLICY", { ms: 700, tone: "mauve", arrive: (s) => { s.nods = ["table"]; } });
      },
    },
    {
      id: "archive",
      label: "Archive old rows",
      caption: "On its run the policy moves rows older than 12 months to archive storage.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["policy", "table", "archive"]; s.runs = 1; });
        step(700, (s) => { s.cells = s.cells.map((c) => (c.age > 12 ? { ...c, state: "match" } : c)); });
        step(400, (s) => { s.archived = s.cells.filter((c) => c.age > 12).length; });
        send("table", "archive", "6 months", { ms: 800, tone: "sky", arrive: (s) => { s.cells = s.cells.map((c) => (c.age > 12 ? { ...c, state: "cold" } : c)); s.nods = ["archive"]; } });
        step(500, (s) => { s.cells = s.cells.filter((c) => c.age <= 12); });
      },
    },
    {
      id: "expire",
      label: "Expire",
      caption: "After the archive period, archived rows are expired and permanently deleted.",
      run: ({ step }) => {
        step(400, (s) => { s.focus = ["policy", "archive"]; s.runs += 1; });
        for (let k = 0; k < 3; k++) step(400, (s) => { s.archived -= 2; s.expired += 2; });
        step(500, (s) => { s.shakes = ["archive"]; });
      },
    },
    {
      id: "caveat",
      label: "Which tables",
      caption: "Lifecycle policies are supported on interactive tables that do not auto-refresh.",
      run: ({ step }) => {
        step(400, (s) => { s.caveat = true; s.focus = ["caveat", "table"]; });
        step(800, (s) => { s.nods = ["caveat"]; });
      },
    },
  ],
});
