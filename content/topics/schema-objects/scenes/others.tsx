import { Activity, Database, FileCog, Hash, Inbox, Timer } from "lucide-react";
import { Node } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// Other schema objects around a table: a file format describes staged files,
// a sequence generates unique numbers, a stream records DML changes to a
// table, and a task runs SQL (here, on a schedule). Names are synthetic.

type S = Base & { level: number; changes: number; ran: boolean };

export default defineScene<S>({
  id: "so-others",
  title: "Other schema objects",
  seed: 313,
  grid: { cols: 12, rows: 6.6 },
  init: () => ({ level: 0, changes: 0, ran: false }),
  actors: {
    stage: { role: "source", at: [0, 1.9, 2.2, 2.6], view: () => <Node icon={Inbox} title="LOAD_STG" sub="staged files" /> },
    fmt: { role: "flow", at: [2.6, 0.3, 2.3, 2.4], view: () => <Node icon={FileCog} title="CSV_FMT" sub="file format" t="sky" /> },
    seq: { role: "flow", at: [2.6, 3.8, 2.5, 2.4], when: (s) => s.level >= 1, view: () => <Node icon={Hash} title="ORDER_SEQ" sub="sequence" t="sky" /> },
    orders: { role: "flow", at: [5.4, 1.9, 2.2, 2.6], view: () => <Node icon={Database} title="ORDERS" sub="table" /> },
    stream: {
      role: "flow",
      at: [7.9, 0.3, 2.6, 2.4],
      when: (s) => s.level >= 2,
      view: (s) => <Node icon={Activity} title="ORD_STREAM" sub="stream" t="sky" status={s.changes ? { label: `${s.changes} changes`, tone: "blue" } : undefined} />,
    },
    task: {
      role: "consumer",
      at: [9.4, 3.8, 2.6, 2.4],
      when: (s) => s.level >= 3,
      view: (s) => <Node icon={Timer} title="DAILY_TASK" sub="task · scheduled" t="sky" status={s.ran ? { label: "ran", tone: "green" } : undefined} />,
    },
  },
  wires: [
    { from: "stage", to: "fmt" },
    { from: "fmt", to: "orders" },
    { from: "seq", to: "orders", when: (s) => s.level >= 1 },
    { from: "orders", to: "stream", when: (s) => s.level >= 2 },
    { from: "stream", to: "task", when: (s) => s.level >= 3 },
  ],
  beats: [
    {
      id: "format",
      label: "File format",
      caption: "The file format CSV_FMT describes the staged files so they can be loaded into ORDERS.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["stage", "fmt", "orders"]; });
        send("stage", "fmt", "files", { ms: 600 });
        send("fmt", "orders", "rows", { ms: 600, arrive: (s) => { s.nods = ["orders"]; } });
      },
    },
    {
      id: "sequence",
      label: "Sequence",
      caption: "The sequence ORDER_SEQ generates unique, sequential numbers, here used as order ids.",
      run: ({ step, send }) => {
        step(400, (s) => { s.level = 1; s.focus = ["seq", "orders"]; });
        send("seq", "orders", "1005", { ms: 600, arrive: (s) => { s.nods = ["orders"]; } });
      },
    },
    {
      id: "stream",
      label: "Stream",
      caption: "The stream ORD_STREAM records the DML changes made to ORDERS.",
      run: ({ step, send }) => {
        step(400, (s) => { s.level = 2; s.focus = ["orders", "stream"]; });
        send("orders", "stream", "INSERT", { ms: 600, arrive: (s) => { s.changes = 1; } });
        send("orders", "stream", "UPDATE", { ms: 600, arrive: (s) => { s.changes = 2; s.nods = ["stream"]; } });
      },
    },
    {
      id: "task",
      label: "Task",
      caption: "The task DAILY_TASK runs a SQL statement on its schedule, here reading the recorded changes.",
      run: ({ step, send }) => {
        step(400, (s) => { s.level = 3; s.focus = ["stream", "task"]; });
        send("stream", "task", "changes", { ms: 700, arrive: (s) => { s.ran = true; s.nods = ["task"]; } });
        step(400, (s) => { s.focus = []; });
      },
    },
  ],
});
