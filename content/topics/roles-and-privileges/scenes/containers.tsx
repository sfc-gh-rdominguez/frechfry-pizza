import { Building2, Database, FolderOpen, Table2, User } from "lucide-react";
import { Callout, Node } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// Every securable object sits in a hierarchy of containers: organization,
// account, database, schema. An object is owned by one role, by default the
// role that created it. In a managed access schema only the schema owner (or a
// role with MANAGE GRANTS) makes grant decisions.

type S = Base & { stage: "nest" | "owner" | "managed" };

const notes = {
  nest: ["Containers", "Tables, views, functions and stages are contained in a schema, schemas in a database, databases in the account, and the account in the organization."],
  owner: ["Ownership", "Each securable object is owned by a single role, by default the role that created it. In a regular schema the owner can grant and revoke privileges on it."],
  managed: ["Managed access schema", "Object owners lose the ability to make grant decisions. Only the schema owner or a role with MANAGE GRANTS can grant privileges on objects in it."],
} as const;

export default defineScene<S>({
  id: "ac-containers",
  title: "Securable objects and their containers",
  seed: 602,
  grid: { cols: 12, rows: 6.8 },
  init: () => ({ stage: "nest" }),
  actors: {
    table: {
      role: "source",
      at: [0, 0.4, 2.2, 2.4],
      view: (s) => <Node icon={Table2} title="ORDERS" sub={s.stage !== "nest" ? "owner SALES_ADMIN" : "table"} />,
    },
    schema: {
      role: "flow",
      at: [2.6, 0.4, 2.2, 2.4],
      view: (s) => <Node icon={FolderOpen} title="RAW" sub="schema" badges={s.stage === "managed" ? [{ label: "managed", tone: "yellow" }] : []} />,
    },
    db: { role: "flow", at: [5.2, 0.4, 2.2, 2.4], view: () => <Node icon={Database} title="SALES_DB" sub="database" /> },
    account: { role: "flow", at: [7.8, 0.4, 2, 2.4], view: () => <Node icon={Building2} title="Account" sub="in the org" /> },
    user: {
      role: "consumer",
      at: [10.2, 0.4, 1.8, 2.4],
      view: () => <Node icon={User} title="Analyst" sub="user" />,
    },
    note: {
      role: "aside",
      at: [0, 3.6, 12, 2.6],
      view: (s) => <Callout title={notes[s.stage][0]} t="sky">{notes[s.stage][1]}</Callout>,
    },
  },
  wires: [
    { from: "table", to: "schema", label: "in" },
    { from: "schema", to: "db", label: "in" },
    { from: "db", to: "account", label: "in" },
    { from: "account", to: "user" },
  ],
  beats: [
    {
      id: "nest",
      label: "Containers",
      caption: "ORDERS sits in schema RAW, in database SALES_DB, in the account.",
      run: ({ step }) => { step(800, (s) => { s.stage = "nest"; s.focus = ["table", "schema", "db", "account", "note"]; }); },
    },
    {
      id: "owner",
      label: "Owner",
      caption: "ORDERS is owned by SALES_ADMIN, the role that created it.",
      run: ({ step }) => { step(800, (s) => { s.stage = "owner"; s.focus = ["table", "note"]; s.nods = ["table"]; }); },
    },
    {
      id: "managed",
      label: "Managed access",
      caption: "With RAW as a managed access schema, grants on ORDERS are decided by the schema owner.",
      run: ({ step }) => {
        step(800, (s) => { s.stage = "managed"; s.focus = ["schema", "note"]; s.nods = ["schema"]; });
        step(400, (s) => { s.focus = []; });
      },
    },
  ],
});
