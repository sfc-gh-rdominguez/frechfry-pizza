import { Radio } from "lucide-react";
import { Node, Query, VersionLog } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";
import { cdcTable, ingest, merge, read, type CdcTable, type DedupOption } from "@/lib/sims/cdc";

// One table, three ways to read it. LATEST_DEDUP merges at query time: fresh
// and exact, but it does more work. LAST_DEDUP reads the last merge point:
// least work, but typically 2–5 minutes behind (and it's the default).
// LATEST_ALL is fresh and returns every version, duplicates included.

type S = Base & { table: CdcTable; merging: boolean };

const EVENTS = 9;
const BURSTS = [3, 3, 3];

const MODES: { id: DedupOption; actor: string; title: string; cost: number }[] = [
  { id: "LATEST_DEDUP", actor: "latest", title: "LATEST_DEDUP", cost: 0.7 },
  { id: "LAST_DEDUP", actor: "last", title: "LAST_DEDUP (default)", cost: 0.3 },
  { id: "LATEST_ALL", actor: "all", title: "LATEST_ALL", cost: 0.45 },
];

function note(s: S, mode: DedupOption) {
  const fresh = read(s.table, "LATEST_DEDUP").length;
  if (mode === "LAST_DEDUP") {
    const behind = fresh - read(s.table, mode).length;
    return behind > 0 ? { label: `${behind} events behind`, tone: "yellow" as const } : { label: "caught up", tone: "green" as const };
  }
  if (mode === "LATEST_ALL") {
    const dups = s.table.versions.filter((v) => v.dup).length;
    return dups ? { label: `includes ${dups} duplicates`, tone: "peach" as const } : { label: "every version", tone: "overlay" as const };
  }
  return { label: "current", tone: "green" as const };
}

export default defineScene<S>({
  id: "freshness",
  title: "Three DEDUP_OPTION modes reading one table",
  seed: 5,
  grid: { cols: 12, rows: 7.5 },
  knobs: [{ id: "dupRate", label: "Redelivery rate", min: 0, max: 0.6, step: 0.1, value: 0.3, format: (v) => `${Math.round(v * 100)}%` }],
  init: () => ({ table: cdcTable(), merging: false }),
  actors: {
    stream: { role: "source", at: [0, 2.58, 1.9, 2.34], view: () => <Node icon={Radio} title="Stream" sub="at-least-once" /> },
    table: {
      role: "flow",
      at: [2.7, 0.7, 4.0, 6.09],
      view: (s) => (
        <VersionLog title="AUDIT_EVENTS" sub="versions in arrival order" badges={[{ label: "Interactive" }, { label: "CDC", tone: "mauve" }]}
                    blocks={s.table.versions.map((v) => ({ id: `v${v.seq}`, label: v.key, dup: v.dup }))} mergedThrough={s.table.mergedThrough} />
      ),
    },
    ...Object.fromEntries(MODES.map((m, i) => [m.actor, {
      role: "consumer" as const,
      at: [7.6, 0.1 + i * 2.45, 4.4, 2.35] as [number, number, number, number],
      view: (s: S) => <Query title={m.title} sql={`DEDUP_OPTION = ${m.id}`} count={read(s.table, m.id).length} cost={m.cost} note={note(s, m.id)} />,
    }])),
  },
  wires: [
    { from: "stream", to: "table" },
    ...MODES.map((m) => ({ from: "table", to: m.actor })),
  ],
  beats: [
    {
      id: "stream",
      label: "Events stream in",
      caption: "Events arrive in batches, some of them twice. Each version is stored on arrival, and no merge has run yet.",
      run: ({ sendAll, rng, knobs }) => {
        let n = 0;
        for (const size of BURSTS) {
          const burst: { key: string; dup: boolean }[] = [];
          for (let i = 0; i < size && n < EVENTS; i++, n++) {
            const key = `e${n + 1}`;
            burst.push({ key, dup: false });
            if (rng.chance(knobs.dupRate)) burst.push({ key, dup: true });
          }
          sendAll(burst.map((b) => ({ from: "stream", to: "table", label: b.key, tone: b.dup ? "peach" : "blue" })), {
            ms: 800,
            arrive: (s) => { for (const b of burst) ingest(s.table, b.key, 1, b.key); s.focus = ["stream", "table"]; },
          });
        }
      },
    },
    {
      id: "read",
      label: "Read three ways",
      caption: "LATEST_DEDUP returns each event once, LATEST_ALL also returns the duplicates, and LAST_DEDUP returns nothing yet.",
      run: ({ step }) => {
        step(1200, (s) => { s.focus = ["table", "latest", "last", "all"]; s.nods = ["latest", "all"]; });
      },
    },
    {
      id: "default",
      label: "The default",
      caption: "LAST_DEDUP is the default option. It reflects the last merge, which is typically 2–5 minutes behind.",
      run: ({ step }) => { step(1200, (s) => { s.focus = ["table", "last"]; s.shakes = ["last"]; }); },
    },
    {
      id: "merge",
      label: "Background merge",
      caption: "The background merge processes the stored versions, and LAST_DEDUP catches up.",
      run: ({ step, s: start }) => {
        const total = start.table.versions.length;
        step(500, (s) => { s.merging = true; s.focus = ["table", "last"]; });
        for (let done = 0; done < total; done += 3) step(650, (s) => merge(s.table, 3));
        step(700, (s) => { s.merging = false; s.nods = ["last"]; });
      },
    },
    {
      id: "pick",
      label: "Choosing an option",
      caption: "Each query can use the option that matches its freshness and cost requirements.",
      run: ({ step }) => { step(900, (s) => { s.focus = []; }); },
    },
  ],
});
