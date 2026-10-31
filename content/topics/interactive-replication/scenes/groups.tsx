import { Boxes, Database, Lock, Zap } from "lucide-react";
import { Callout, Node } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";
import { RegionTag } from "./region";

// A replication group in the source account lists what travels as a unit.
// A refresh copies the interactive table and warehouse definition to the
// target, where they appear as read-only secondaries.

type S = Base & { members: string[]; tbl: boolean; wh: boolean; ro: boolean };

export default defineScene<S>({
  id: "rp-groups",
  title: "Interactive objects in a replication group",
  seed: 11,
  grid: { cols: 12, rows: 6 },
  init: () => ({ members: [], tbl: false, wh: false, ro: false }),
  actors: {
    pr: { role: "aside", at: [0, 0, 4.4, 0.7], view: () => <RegionTag name="us-west-2" role="source account" t="blue" /> },
    sr: { role: "aside", at: [7.6, 0, 4.4, 0.7], view: () => <RegionTag name="eu-west-1" role="target account" t="mauve" /> },
    ptable: { role: "source", at: [0, 0.9, 4.4, 1.7], view: () => <Node icon={Database} title="ACTIVITY" sub="interactive table · primary" badges={[{ label: "Interactive" }]} /> },
    pwh: { role: "source", at: [0, 3.0, 4.4, 1.7], view: () => <Node icon={Zap} title="FEED_IWH" sub="interactive warehouse · primary" status={{ label: "running", tone: "green" }} /> },
    group: {
      role: "flow",
      at: [4.9, 1.1, 2.2, 3.4],
      view: (s) => (
        <Node icon={Boxes} title="Group" sub="replicated as a unit" t={s.members.length ? "teal" : undefined}
              badges={s.members.length ? s.members.map((m) => ({ label: m, tone: "teal" as const })) : [{ label: "empty", tone: "overlay" }]} />
      ),
    },
    stable: {
      role: "consumer",
      at: [7.6, 0.9, 4.4, 1.7],
      view: (s) => <Node icon={Database} title="ACTIVITY" sub={s.tbl ? "secondary replica" : "not yet replicated"} t={s.tbl ? "mauve" : "overlay"}
                         status={s.ro ? { label: "read-only", tone: "yellow" } : undefined} />,
    },
    swh: {
      role: "consumer",
      at: [7.6, 3.0, 4.4, 1.7],
      view: (s) => <Node icon={Zap} title="FEED_IWH" sub={s.wh ? "secondary replica" : "not yet replicated"} t={s.wh ? "mauve" : "overlay"} />,
    },
    note: {
      role: "aside",
      at: [4.9, 4.9, 7.1, 1.1],
      when: (s) => s.ro,
      view: () => <Callout icon={Lock} title="Read-only secondaries" t="yellow">Writable only after a failover group is promoted.</Callout>,
    },
  },
  wires: [
    { from: "ptable", to: "group" },
    { from: "pwh", to: "group" },
    { from: "group", to: "stable", dashed: true },
    { from: "group", to: "swh", dashed: true },
  ],
  beats: [
    {
      id: "source",
      label: "Two accounts",
      caption: "The source account holds an interactive table and warehouse; the target account holds nothing yet.",
      run: ({ step }) => { step(800, (s) => { s.focus = ["pr", "sr", "ptable", "pwh", "stable", "swh"]; }); },
    },
    {
      id: "add",
      label: "Add to a group",
      caption: "The database and the warehouse are added to one replication group.",
      run: ({ send }) => {
        send("ptable", "group", "database", { arrive: (s) => { s.members = ["database"]; s.focus = ["ptable", "group"]; s.nods = ["group"]; } });
        send("pwh", "group", "warehouse", { arrive: (s) => { s.members = ["database", "warehouse"]; s.focus = ["pwh", "group"]; s.nods = ["group"]; } });
      },
    },
    {
      id: "refresh",
      label: "Refresh",
      caption: "A refresh copies the table and the warehouse to the target account.",
      run: ({ sendAll, step }) => {
        step(300, (s) => { s.focus = ["group", "stable", "swh"]; });
        sendAll([{ from: "group", to: "stable", label: "table data", tone: "teal" }, { from: "group", to: "swh", label: "warehouse", tone: "teal" }],
                { ms: 1100, arrive: (s) => { s.tbl = true; s.wh = true; s.nods = ["stable", "swh"]; } });
      },
    },
    {
      id: "readonly",
      label: "Read-only replicas",
      caption: "The replicas in the target account are secondary objects with read-only access.",
      run: ({ step }) => { step(900, (s) => { s.ro = true; s.focus = ["stable", "swh", "note"]; }); },
    },
  ],
});
