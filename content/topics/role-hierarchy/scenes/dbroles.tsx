import { Table2, User, Users } from "lucide-react";
import { Callout, Node } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// A database role scopes privileges to one database. It cannot be activated
// in a session, so it is granted to an account role. Account roles cannot be
// granted to database roles.

type Stage = "scope" | "grant" | "limit";
type S = Base & { stage: Stage; priv: boolean; linked: boolean; user: boolean };

const notes: Record<Stage, [string, string]> = {
  scope: ["Database role", "Created by the database owner. Privileges granted to it are limited to objects in SALES_DB."],
  grant: ["Granted to an account role", "GRANT DATABASE ROLE sales_db.reader TO ROLE analyst: only account roles can be active in a session."],
  limit: ["One direction only", "Account roles cannot be granted to database roles."],
};

export default defineScene<S>({
  id: "rh-dbroles",
  title: "Account roles and database roles",
  seed: 614,
  grid: { cols: 12, rows: 6 },
  init: () => ({ stage: "scope", priv: false, linked: false, user: false }),
  actors: {
    table: { role: "source", at: [0, 0.3, 2.6, 2.4], view: () => <Node icon={Table2} title="ORDERS" sub="SALES_DB.RAW" /> },
    dbrole: {
      role: "flow",
      at: [3.2, 0.3, 2.9, 2.8],
      view: (s) => <Node icon={Users} title="READER" sub="database role" t="sky" badges={s.priv ? [{ label: "SELECT", tone: "green" }] : []} />,
    },
    acct: {
      role: "flow",
      at: [6.6, 0.3, 2.6, 2.4],
      view: (s) => <Node icon={Users} title="ANALYST" sub="account role" t="mauve" badges={s.linked ? [{ label: "READER", tone: "sky" }] : []} />,
    },
    user: {
      role: "consumer",
      at: [9.8, 0.3, 2.2, 2.4],
      view: (s) => <Node icon={User} title="User A" sub="session" status={s.user ? { label: "SELECT", tone: "green" } : undefined} />,
    },
    note: {
      role: "aside",
      at: [0, 3.4, 12, 2.2],
      view: (s) => <Callout title={notes[s.stage][0]} t="sky">{notes[s.stage][1]}</Callout>,
    },
  },
  wires: [
    { from: "table", to: "dbrole" },
    { from: "dbrole", to: "acct" },
    { from: "acct", to: "user" },
  ],
  beats: [
    {
      id: "scope",
      label: "Database role",
      caption: "The database role SALES_DB.READER holds SELECT on ORDERS, inside SALES_DB only.",
      run: ({ step, send }) => {
        step(300, (s) => { s.stage = "scope"; s.focus = ["table", "dbrole", "note"]; });
        send("table", "dbrole", "SELECT", { ms: 800, tone: "green", arrive: (s) => { s.priv = true; } });
      },
    },
    {
      id: "grant",
      label: "To an account role",
      caption: "READER is granted to the account role ANALYST, which a session can activate.",
      run: ({ step, send }) => {
        step(300, (s) => { s.stage = "grant"; s.focus = ["dbrole", "acct", "user", "note"]; });
        send("dbrole", "acct", "READER", { ms: 700, tone: "sky", arrive: (s) => { s.linked = true; } });
        send("acct", "user", "ANALYST", { ms: 700, tone: "mauve", arrive: (s) => { s.user = true; s.nods = ["user"]; } });
      },
    },
    {
      id: "limit",
      label: "Not the reverse",
      caption: "An account role such as ANALYST cannot be granted to a database role.",
      run: ({ step }) => {
        step(800, (s) => { s.stage = "limit"; s.focus = ["acct", "dbrole", "note"]; s.shakes = ["dbrole"]; });
        step(400, (s) => { s.focus = []; });
      },
    },
  ],
});
