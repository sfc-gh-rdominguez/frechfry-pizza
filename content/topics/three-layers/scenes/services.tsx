import { Database, User, Zap } from "lucide-react";
import { Checklist, Node, type ChecklistItem } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// Cloud services coordinate a request from sign-in to dispatch. They sit
// above the data path: requests go to them, data moves underneath, from
// storage through the warehouse to the user.

type Step = "auth" | "access" | "parse" | "dispatch";
type S = Base & { done: Step[]; wh: "suspended" | "running"; answered: boolean };

const STEPS: { id: Step; label: string }[] = [
  { id: "auth", label: "Authentication" },
  { id: "access", label: "Access control" },
  { id: "parse", label: "Parsing and optimization" },
  { id: "dispatch", label: "Dispatch to a warehouse" },
];
const items = (s: S): ChecklistItem[] => STEPS.map((x) => ({
  id: x.id, label: x.label, mark: s.done.includes(x.id) ? "✓" : "·", tone: s.done.includes(x.id) ? "green" : undefined, dim: !s.done.includes(x.id),
}));

export default defineScene<S>({
  id: "tl-services",
  title: "Cloud services: coordinating a request",
  seed: 103,
  grid: { cols: 12, rows: 6.6 },
  init: () => ({ done: [], wh: "suspended", answered: false }),
  actors: {
    storage: { role: "source", at: [0, 4.0, 2.8, 2.5], view: () => <Node icon={Database} title="Storage" sub="tables in cloud storage" /> },
    wh: { role: "flow", at: [3.6, 4.0, 2.8, 2.5], view: (s) => <Node icon={Zap} title="Warehouse" sub="runs the query" status={{ label: s.wh, tone: s.wh === "running" ? "green" : "overlay" }} /> },
    services: { role: "flow", at: [5.0, 0, 4.6, 3.5], view: (s) => <Checklist title="Cloud services" items={items(s)} t="sky" /> },
    user: { role: "consumer", at: [9.7, 4.0, 2.3, 2.5], view: (s) => <Node icon={User} title="User" sub="runs a query" status={s.answered ? { label: "results", tone: "green" } : undefined} /> },
  },
  wires: [
    { from: "storage", to: "wh" },
    { from: "wh", to: "user" },
  ],
  beats: [
    {
      id: "sign-in",
      label: "Sign in",
      caption: "Signing in is handled by cloud services, which authenticate the user.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["user", "services"]; });
        send("user", "services", "sign in", { request: true, ms: 700, tone: "sky", arrive: (s) => { s.done = ["auth"]; s.nods = ["services"]; } });
      },
    },
    {
      id: "submit",
      label: "Check and plan",
      caption: "When a query is submitted, cloud services check access, then parse and optimize the query.",
      run: ({ step, send }) => {
        send("user", "services", "SELECT", { request: true, ms: 700, tone: "sky", arrive: (s) => { s.done = ["auth", "access"]; } });
        step(700, (s) => { s.done = ["auth", "access", "parse"]; s.nods = ["services"]; });
      },
    },
    {
      id: "dispatch",
      label: "Dispatch",
      caption: "The query is dispatched to a virtual warehouse to run.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["services", "wh"]; });
        send("services", "wh", "query", { request: true, ms: 700, tone: "sky", arrive: (s) => { s.done = STEPS.map((x) => x.id); s.wh = "running"; s.nods = ["wh"]; } });
      },
    },
    {
      id: "run",
      label: "Run",
      caption: "The warehouse reads the data it needs from storage, and the results are returned to the user.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["storage", "wh", "user"]; });
        send("wh", "storage", "read", { request: true, ms: 550 });
        send("storage", "wh", "data", { ms: 650 });
        send("wh", "user", "results", { ms: 650, tone: "green", arrive: (s) => { s.answered = true; s.nods = ["user"]; } });
        step(500, (s) => { s.focus = []; });
      },
    },
  ],
});
