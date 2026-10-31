import { User } from "lucide-react";
import { Checklist, Node, type ChecklistItem } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// Cloning a database is recursive, with documented exceptions: external tables
// are not cloned, internal named stages only with INCLUDE INTERNAL STAGES, and
// table stages are cloned empty. Grants on child objects are inherited; grants
// on the database itself are not. Object names are synthetic.

type Phase = "start" | "cloned" | "excluded" | "grants";
type S = Base & { phase: Phase };

const SRC: [string, string][] = [
  ["sch", "schema PUBLIC"],
  ["tbl", "tables ORDERS, CUSTOMERS"],
  ["ext", "external table EVENTS_EXT"],
  ["stg", "internal stage LANDING"],
  ["g1", "grant: SELECT on ORDERS"],
  ["g2", "grant: USAGE on SALES_DB"],
];

const source = (): ChecklistItem[] => SRC.map(([id, label]) => ({ id, label, mark: "•", tone: "overlay" }));

const clone = (s: S): ChecklistItem[] => {
  if (s.phase === "start") return [];
  const out: ChecklistItem[] = [
    { id: "sch", label: "schema PUBLIC", mark: "✓", tone: "green" },
    { id: "tbl", label: "tables ORDERS, CUSTOMERS", mark: "✓", tone: "green" },
  ];
  if (s.phase !== "cloned") {
    out.push({ id: "ext", label: "external table: not cloned", mark: "✕", tone: "red" });
    out.push({ id: "stg", label: "internal stage: needs INCLUDE INTERNAL STAGES", mark: "·", tone: "yellow" });
  }
  if (s.phase === "grants") {
    out.push({ id: "g1", label: "SELECT on ORDERS: inherited", mark: "✓", tone: "green" });
    out.push({ id: "g2", label: "USAGE on SALES_DEV: grant again", mark: "✕", tone: "red" });
  }
  return out;
};

export default defineScene<S>({
  id: "cln-database",
  title: "Cloning a database",
  seed: 403,
  grid: { cols: 12, rows: 6 },
  init: () => ({ phase: "start" }),
  actors: {
    src: { role: "source", at: [0, 0, 4.0, 5.6], view: () => <Checklist title="SALES_DB" sub="source database" items={source()} /> },
    dev: {
      role: "flow",
      at: [4.4, 0, 5.0, 5.6],
      view: (s) => <Checklist title="SALES_DEV" sub={s.phase === "start" ? "not created yet" : "clone of SALES_DB"} items={clone(s)} t={s.phase === "start" ? undefined : "green"} />,
    },
    user: { role: "consumer", at: [9.8, 1.6, 2.2, 2.4], view: () => <Node icon={User} title="Developer" sub="uses SALES_DEV" /> },
  },
  wires: [
    { from: "src", to: "dev" },
    { from: "dev", to: "user" },
  ],
  beats: [
    {
      id: "recursive",
      label: "Recursive",
      caption: "Cloning SALES_DB clones its schemas and tables, each table with a snapshot of its data.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["user", "src"]; });
        send("user", "src", "CREATE DATABASE … CLONE", { request: true, ms: 900 });
        send("src", "dev", "schemas, tables", { ms: 800, tone: "green", arrive: (s) => { s.phase = "cloned"; s.nods = ["dev"]; s.focus = ["src", "dev"]; } });
      },
    },
    {
      id: "excluded",
      label: "Not everything",
      caption: "External tables are not cloned, and internal named stages are cloned only when INCLUDE INTERNAL STAGES is specified.",
      run: ({ step }) => {
        step(900, (s) => { s.phase = "excluded"; s.focus = ["src", "dev"]; });
      },
    },
    {
      id: "grants",
      label: "Privileges",
      caption: "Grants on the cloned tables are inherited from the source, but grants on SALES_DB itself are not.",
      run: ({ step }) => {
        step(900, (s) => { s.phase = "grants"; s.focus = ["dev"]; s.nods = ["dev"]; });
        step(500, (s) => { s.focus = []; });
      },
    },
  ],
});
