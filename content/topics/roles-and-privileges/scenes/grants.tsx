import { Table2, User, Users } from "lucide-react";
import { Callout, Node } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// GRANT <privilege> ... TO ROLE gives a role a privilege; GRANT ROLE ... TO
// USER gives a user the role; REVOKE removes a privilege. REVOKE defaults to
// RESTRICT, which fails if the privilege was re-granted; CASCADE also revokes
// the dependent grants.

type S = Base & { priv: boolean; member: boolean; sql: string };

const SQL = {
  priv: "GRANT SELECT ON TABLE sales_db.raw.orders TO ROLE analyst;",
  role: "GRANT ROLE analyst TO USER user_a;",
  revoke: "REVOKE SELECT ON TABLE sales_db.raw.orders FROM ROLE analyst;",
  option: "GRANT SELECT ON TABLE sales_db.raw.orders TO ROLE analyst WITH GRANT OPTION;",
};

export default defineScene<S>({
  id: "ac-grants",
  title: "GRANT and REVOKE",
  seed: 604,
  grid: { cols: 12, rows: 6.4 },
  init: () => ({ priv: false, member: false, sql: "" }),
  actors: {
    table: { role: "source", at: [0, 0.4, 2.8, 2.4], view: () => <Node icon={Table2} title="ORDERS" sub="SALES_DB.RAW" /> },
    role: {
      role: "flow",
      at: [4.4, 0.4, 3, 2.4],
      view: (s) => <Node icon={Users} title="ANALYST" sub="role" t="mauve" badges={s.priv ? [{ label: "SELECT on ORDERS", tone: "green" }] : [{ label: "no privileges", tone: "overlay" }]} />,
    },
    user: {
      role: "consumer",
      at: [9.2, 0.4, 2.8, 2.4],
      view: (s) => <Node icon={User} title="User A" sub={s.member ? "granted ANALYST" : "user"} status={s.member ? (s.priv ? { label: "can SELECT", tone: "green" } : { label: "denied", tone: "red" }) : undefined} />,
    },
    sql: {
      role: "aside",
      at: [0, 3.6, 12, 2.4],
      view: (s) => <Callout title="Statement" t="sky"><code>{s.sql || "…"}</code></Callout>,
    },
  },
  wires: [
    { from: "table", to: "role" },
    { from: "role", to: "user" },
  ],
  beats: [
    {
      id: "privilege",
      label: "Grant a privilege",
      caption: "GRANT … TO ROLE gives ANALYST the SELECT privilege on ORDERS.",
      run: ({ step, send }) => {
        step(300, (s) => { s.sql = SQL.priv; s.focus = ["table", "role", "sql"]; });
        send("table", "role", "SELECT", { ms: 800, tone: "green", arrive: (s) => { s.priv = true; s.nods = ["role"]; } });
      },
    },
    {
      id: "role",
      label: "Grant the role",
      caption: "GRANT ROLE … TO USER gives User A the ANALYST role and, through it, SELECT on ORDERS.",
      run: ({ step, send }) => {
        step(300, (s) => { s.sql = SQL.role; s.focus = ["role", "user", "sql"]; });
        send("role", "user", "ANALYST", { ms: 800, tone: "mauve", arrive: (s) => { s.member = true; s.nods = ["user"]; } });
      },
    },
    {
      id: "revoke",
      label: "Revoke",
      caption: "REVOKE … FROM ROLE removes SELECT from ANALYST, so User A can no longer query ORDERS.",
      run: ({ step, send }) => {
        step(300, (s) => { s.sql = SQL.revoke; s.focus = ["table", "role", "user", "sql"]; });
        send("role", "table", "REVOKE", { request: true, ms: 800, tone: "red", arrive: (s) => { s.priv = false; s.shakes = ["user"]; } });
      },
    },
    {
      id: "option",
      label: "Grant option",
      caption: "WITH GRANT OPTION lets ANALYST grant SELECT on ORDERS to other roles.",
      run: ({ step, send }) => {
        step(300, (s) => { s.sql = SQL.option; s.focus = ["table", "role", "sql"]; });
        send("table", "role", "SELECT + grant option", { ms: 800, tone: "green", arrive: (s) => { s.priv = true; s.nods = ["role"]; } });
        step(400, (s) => { s.focus = []; });
      },
    },
  ],
});
