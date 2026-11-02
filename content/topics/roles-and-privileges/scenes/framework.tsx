import { Database, User, Users } from "lucide-react";
import { Callout, Node } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// Snowflake's access control combines DAC (every object has an owner who can
// grant access), RBAC (privileges to roles, roles to users) and UBAC
// (privileges directly to users). Names are synthetic.

type S = Base & { owned: boolean; toRole: boolean; toUsers: boolean; direct: boolean };

const notes: Record<string, [string, string]> = {
  dac: ["Discretionary access control", "Each object has an owner, a role with OWNERSHIP on it, and the owner can grant access to the object."],
  rbac: ["Role-based access control", "Privileges are granted to a role, and the role is granted to users. This is the usual way to manage access."],
  ubac: ["User-based access control", "A privilege can also be granted directly to a user. It is considered only when secondary roles are set to ALL."],
};

export default defineScene<S>({
  id: "ac-framework",
  title: "The access control framework",
  seed: 601,
  grid: { cols: 12, rows: 7.4 },
  init: () => ({ owned: false, toRole: false, toUsers: false, direct: false }),
  actors: {
    table: {
      role: "source",
      at: [0, 1.2, 3, 2.6],
      view: (s) => <Node icon={Database} title="ORDERS" sub={s.owned ? "table · owner SALES_ADMIN" : "table"} status={s.owned ? { label: "owned", tone: "peach" } : undefined} />,
    },
    role: {
      role: "flow",
      at: [4.4, 0.2, 3.2, 2.9],
      view: (s) => <Node icon={Users} title="ANALYST" sub="role" t="mauve" badges={s.toRole ? [{ label: "SELECT", tone: "green" }] : []} />,
    },
    userA: {
      role: "consumer",
      at: [9.2, 0, 2.8, 2.5],
      view: (s) => <Node icon={User} title="User A" sub="granted ANALYST" status={s.toUsers ? { label: "access", tone: "green" } : undefined} />,
    },
    userB: {
      role: "consumer",
      at: [9.2, 2.7, 2.8, 2.5],
      view: (s) => <Node icon={User} title="User B" sub={s.direct ? "direct grant" : "no role"} status={s.direct ? { label: "access", tone: "yellow" } : undefined} />,
    },
    note: {
      role: "aside",
      at: [0, 5.4, 12, 1.9],
      view: (s) => {
        const [t, body] = notes[s.direct ? "ubac" : s.toRole ? "rbac" : "dac"];
        return <Callout title={t} t="sky">{body}</Callout>;
      },
    },
  },
  wires: [
    { from: "table", to: "role" },
    { from: "role", to: "userA" },
    { from: "table", to: "userB", dashed: true, when: (s) => s.direct },
  ],
  beats: [
    {
      id: "dac",
      label: "Owner",
      caption: "ORDERS is owned by the SALES_ADMIN role, which can grant access to it.",
      run: ({ step }) => { step(800, (s) => { s.owned = true; s.focus = ["table", "note"]; s.nods = ["table"]; }); },
    },
    {
      id: "rbac",
      label: "Through a role",
      caption: "SELECT on ORDERS is granted to the ANALYST role, and ANALYST is granted to User A.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["table", "role", "userA", "note"]; });
        send("table", "role", "SELECT", { ms: 700, tone: "green", arrive: (s) => { s.toRole = true; } });
        send("role", "userA", "ANALYST", { ms: 700, tone: "mauve", arrive: (s) => { s.toUsers = true; s.nods = ["userA"]; } });
      },
    },
    {
      id: "ubac",
      label: "Directly to a user",
      caption: "User B holds a privilege granted directly to the user rather than through a role.",
      run: ({ step, send }) => {
        step(300, (s) => { s.direct = true; s.focus = ["table", "userB", "note"]; });
        send("table", "userB", "SELECT", { ms: 800, tone: "yellow", arrive: (s) => { s.nods = ["userB"]; } });
        step(400, (s) => { s.focus = []; });
      },
    },
  ],
});
