import { Table2, User, Users, Zap } from "lucide-react";
import { Callout, Node } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// Granting a role to another role forms a hierarchy; privileges are inherited
// by every role above. ORDERS_READ holds SELECT on ORDERS; it is granted to
// ANALYST, which also holds USAGE on REPORT_WH; ANALYST is granted to a user.

type S = Base & { readPriv: boolean; nested: boolean; whPriv: boolean; user: boolean; note: "grant" | "nest" | "user" | "owner" };

const notes = {
  grant: ["Privileges to roles", "SELECT on ORDERS goes to ORDERS_READ; USAGE on REPORT_WH goes to ANALYST."],
  nest: ["Inherited upward", "GRANT ROLE orders_read TO ROLE analyst: ANALYST now inherits SELECT on ORDERS."],
  user: ["The user holds all of it", "GRANT ROLE analyst TO USER user_a: User A has both privileges through ANALYST."],
  owner: ["Ownership is not inheritance", "A role that owns ORDERS_READ does not inherit its privileges. Inheritance happens only within a role hierarchy."],
} as const;

export default defineScene<S>({
  id: "rh-inherit",
  title: "Roles granted to roles",
  seed: 611,
  grid: { cols: 12, rows: 7.4 },
  init: () => ({ readPriv: false, nested: false, whPriv: false, user: false, note: "grant" }),
  actors: {
    table: { role: "source", at: [0, 0, 2.8, 2.3], view: () => <Node icon={Table2} title="ORDERS" sub="table" /> },
    wh: { role: "source", at: [0, 2.6, 2.8, 2.3], view: () => <Node icon={Zap} title="REPORT_WH" sub="warehouse" t="peach" /> },
    read: {
      role: "flow",
      at: [3.4, 0, 2.9, 2.8],
      view: (s) => <Node icon={Users} title="ORDERS_READ" sub="role" t="mauve" badges={s.readPriv ? [{ label: "SELECT", tone: "green" }] : []} />,
    },
    analyst: {
      role: "flow",
      at: [6.7, 1.0, 2.7, 3.4],
      view: (s) => (
        <Node icon={Users} title="ANALYST" sub="role" t="mauve"
          badges={[...(s.nested ? [{ label: "SELECT", tone: "green" as const }] : []), ...(s.whPriv ? [{ label: "USAGE", tone: "green" as const }] : [])]} />
      ),
    },
    user: {
      role: "consumer",
      at: [9.8, 1.2, 2.2, 2.8],
      view: (s) => <Node icon={User} title="User A" sub="user" status={s.user ? { label: "both", tone: "green" } : undefined} />,
    },
    note: {
      role: "aside",
      at: [0, 5.3, 12, 1.9],
      view: (s) => <Callout title={notes[s.note][0]} t="sky">{notes[s.note][1]}</Callout>,
    },
  },
  wires: [
    { from: "table", to: "read" },
    { from: "read", to: "analyst", label: "granted to" },
    { from: "wh", to: "analyst" },
    { from: "analyst", to: "user" },
  ],
  beats: [
    {
      id: "grant",
      label: "Privileges",
      caption: "ORDERS_READ holds SELECT on ORDERS and ANALYST holds USAGE on REPORT_WH.",
      run: ({ step, sendAll }) => {
        step(300, (s) => { s.note = "grant"; s.focus = ["table", "wh", "read", "analyst", "note"]; });
        sendAll([{ from: "table", to: "read", label: "SELECT", tone: "green" }, { from: "wh", to: "analyst", label: "USAGE", tone: "green" }], { ms: 800, arrive: (s) => { s.readPriv = true; s.whPriv = true; } });
      },
    },
    {
      id: "nest",
      label: "Role to role",
      caption: "ORDERS_READ is granted to ANALYST, so ANALYST inherits SELECT on ORDERS.",
      run: ({ step, send }) => {
        step(300, (s) => { s.note = "nest"; s.focus = ["read", "analyst", "note"]; });
        send("read", "analyst", "ORDERS_READ", { ms: 800, tone: "mauve", arrive: (s) => { s.nested = true; s.nods = ["analyst"]; } });
      },
    },
    {
      id: "user",
      label: "Role to user",
      caption: "ANALYST is granted to User A, who holds every privilege in the hierarchy below it.",
      run: ({ step, send }) => {
        step(300, (s) => { s.note = "user"; s.focus = ["analyst", "user", "note"]; });
        send("analyst", "user", "ANALYST", { ms: 800, tone: "mauve", arrive: (s) => { s.user = true; s.nods = ["user"]; } });
      },
    },
    {
      id: "owner",
      label: "Not ownership",
      caption: "Owning a role is different from being granted it: the owner does not inherit its privileges.",
      run: ({ step }) => {
        step(800, (s) => { s.note = "owner"; s.focus = ["read", "note"]; });
        step(400, (s) => { s.focus = []; });
      },
    },
  ],
});
