import { User, Users, Workflow } from "lucide-react";
import { Node, Row } from "@/components/actors";
import { defineScene, type Base, type Tone } from "@/lib/engine/scene";

// Three kinds of table created by one ETL session: permanent and transient
// tables are visible to other users with privileges and persist until dropped;
// a temporary table is visible only in its session and is purged when the
// session ends. Table names are synthetic.

type Phase = "start" | "created" | "visible" | "ended";
type S = Base & { phase: Phase };

const v = (label: string, tone: Tone) => ({ label, tone });

export default defineScene<S>({
  id: "ty-lifetime",
  title: "Permanent, transient and temporary",
  seed: 501,
  grid: { cols: 12, rows: 5.8 },
  init: () => ({ phase: "start" }),
  actors: {
    etl: { role: "source", at: [0, 1.3, 2.4, 3.1], view: (s) => <Node icon={Workflow} title="ETL session" sub="creates three tables" status={s.phase === "ended" ? { label: "session ended", tone: "overlay" } : undefined} /> },
    perm: {
      role: "flow",
      at: [3.0, 0.2, 5.6, 1.5],
      when: (s) => s.phase !== "start",
      view: (s) => <Row title="ORDERS" sub="permanent (the default)" verdict={s.phase === "visible" ? v("visible to others", "green") : s.phase === "ended" ? v("persists", "green") : undefined} />,
    },
    trans: {
      role: "flow",
      at: [3.0, 2.15, 5.6, 1.5],
      when: (s) => s.phase !== "start",
      view: (s) => <Row title="STG_ORDERS" sub="CREATE TRANSIENT TABLE" verdict={s.phase === "visible" ? v("visible to others", "green") : s.phase === "ended" ? v("persists", "green") : undefined} />,
    },
    temp: {
      role: "flow",
      at: [3.0, 4.1, 5.6, 1.5],
      when: (s) => s.phase !== "start",
      view: (s) => <Row title="TMP_ORDERS" sub="CREATE TEMPORARY TABLE" t={s.phase === "ended" ? "red" : undefined} verdict={s.phase === "visible" ? v("this session only", "yellow") : s.phase === "ended" ? v("purged", "red") : undefined} />,
    },
    same: { role: "consumer", at: [9.2, 0.2, 2.8, 2.3], view: () => <Node icon={User} title="Same session" sub="the ETL job's queries" /> },
    other: { role: "consumer", at: [9.2, 3.2, 2.8, 2.3], view: () => <Node icon={Users} title="Other users" sub="with privileges" /> },
  },
  wires: [
    { from: "etl", to: "perm", when: (s) => s.phase !== "start" },
    { from: "etl", to: "trans", when: (s) => s.phase !== "start" },
    { from: "etl", to: "temp", when: (s) => s.phase !== "start" },
  ],
  beats: [
    {
      id: "create",
      label: "Create",
      caption: "One session creates a permanent, a transient and a temporary table.",
      run: ({ step }) => {
        step(300, (s) => { s.focus = ["etl"]; });
        step(900, (s) => { s.phase = "created"; s.focus = ["etl", "perm", "trans", "temp"]; });
      },
    },
    {
      id: "visible",
      label: "Who sees them",
      caption: "Other users with privileges can query the permanent and transient tables, but the temporary table exists only in its own session.",
      run: ({ step, sendAll }) => {
        step(300, (s) => { s.phase = "visible"; s.focus = ["perm", "trans", "temp", "other", "same"]; });
        sendAll([{ from: "perm", to: "other", label: "rows" }, { from: "trans", to: "other", label: "rows" }, { from: "temp", to: "same", label: "rows", tone: "yellow" }], { ms: 800 });
      },
    },
    {
      id: "ended",
      label: "Session ends",
      caption: "When the session ends, the temporary table is purged and cannot be recovered, while the other two persist until dropped.",
      run: ({ step }) => {
        step(900, (s) => { s.phase = "ended"; s.shakes = ["temp"]; s.focus = ["etl", "perm", "trans", "temp"]; });
        step(500, (s) => { s.focus = []; });
      },
    },
  ],
});
