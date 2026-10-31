import { Database, ShieldCheck, User } from "lucide-react";
import { Checklist, Node, type ChecklistItem } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// Before anything runs, cloud services authenticate the user and authorize the
// query against the session's active role. Privileges are granted to roles;
// unless a grant allows access, access is denied. Role names are synthetic.

type Mark = "pending" | "ok" | "no";
type S = Base & { auth: Mark; analyst: Mark; guest: Mark };

const mark = (m: Mark) => (m === "ok" ? "✓" : m === "no" ? "✕" : "·");
const tone = (m: Mark) => (m === "ok" ? ("green" as const) : m === "no" ? ("red" as const) : undefined);
const items = (s: S): ChecklistItem[] => [
  { id: "auth", label: "User authenticated", mark: mark(s.auth), tone: tone(s.auth), dim: s.auth === "pending" },
  { id: "analyst", label: "ANALYST: SELECT on ORDERS", mark: mark(s.analyst), tone: tone(s.analyst), dim: s.analyst === "pending" },
  { id: "guest", label: "REPORT_VIEWER: SELECT on ORDERS", mark: mark(s.guest), tone: tone(s.guest), dim: s.guest === "pending" },
];

export default defineScene<S>({
  id: "lq-access",
  title: "Authentication and access control",
  seed: 201,
  grid: { cols: 12, rows: 6 },
  init: () => ({ auth: "pending", analyst: "pending", guest: "pending" }),
  actors: {
    table: { role: "source", at: [0, 1.6, 2.8, 2.6], view: () => <Node icon={Database} title="ORDERS" sub="SELECT granted to ANALYST" /> },
    services: { role: "flow", at: [3.6, 0.6, 4.6, 4.6], view: (s) => <Checklist title="Cloud services" sub="authentication and access control" items={items(s)} t="sky" /> },
    analyst: {
      role: "consumer",
      at: [9.2, 0.2, 2.8, 2.6],
      view: (s) => <Node icon={User} title="Analyst" sub="active role ANALYST" status={s.analyst === "ok" ? { label: "allowed", tone: "green" } : s.auth === "ok" ? { label: "signed in", tone: "blue" } : undefined} />,
    },
    viewer: {
      role: "consumer",
      at: [9.2, 3.2, 2.8, 2.6],
      view: (s) => <Node icon={ShieldCheck} title="Viewer" sub="active role REPORT_VIEWER" status={s.guest === "no" ? { label: "denied", tone: "red" } : undefined} />,
    },
  },
  beats: [
    {
      id: "sign-in",
      label: "Sign in",
      caption: "Cloud services authenticate the user when they sign in, and the session starts with an active role.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["analyst", "services"]; });
        send("analyst", "services", "sign in", { request: true, ms: 700, tone: "sky", arrive: (s) => { s.auth = "ok"; s.nods = ["analyst"]; } });
      },
    },
    {
      id: "allowed",
      label: "Authorized",
      caption: "The query is allowed because the session's active role, ANALYST, has been granted SELECT on ORDERS.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["analyst", "services", "table"]; });
        send("analyst", "services", "SELECT … FROM orders", { request: true, ms: 800, tone: "sky", arrive: (s) => { s.analyst = "ok"; s.nods = ["services"]; } });
      },
    },
    {
      id: "denied",
      label: "Denied",
      caption: "The same query from a session whose active role has no grant on ORDERS is denied.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["viewer", "services"]; });
        send("viewer", "services", "SELECT … FROM orders", { request: true, ms: 800, tone: "red", arrive: (s) => { s.guest = "no"; s.shakes = ["viewer"]; } });
        step(500, (s) => { s.focus = []; });
      },
    },
  ],
});
