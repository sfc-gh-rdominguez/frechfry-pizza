import { Database, ShieldCheck, Wrench } from "lucide-react";
import { Checklist, Node } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";
import { item, type Mark } from "./sim";

// In a managed access schema, object owners can't grant privileges on their
// objects; only the schema owner or a role with MANAGE GRANTS can.

type S = Base & { managed: boolean; regular: Mark; owner: Mark; schema: Mark };

export default defineScene<S>({
  id: "og-managed",
  title: "Managed access schemas",
  seed: 704,
  grid: { cols: 12, rows: 6 },
  init: () => ({ managed: false, regular: "pending", owner: "pending", schema: "pending" }),
  actors: {
    orders: {
      role: "source",
      at: [0, 1.6, 2.8, 2.6],
      view: (s) => <Node icon={Database} title="ORDERS" sub="owner: DATA_ENG" badges={[{ label: s.managed ? "managed schema" : "regular schema", tone: s.managed ? "mauve" : undefined }]} />,
    },
    grants: {
      role: "flow",
      at: [3.4, 0.6, 5.2, 4.6],
      view: (s) => (
        <Checklist
          title="GRANT SELECT on ORDERS"
          sub="who may grant"
          t="sky"
          items={[
            item("reg", "Object owner, regular schema", s.regular),
            item("own", "Object owner, managed schema", s.owner),
            item("sch", "Schema owner, managed schema", s.schema),
          ]}
        />
      ),
    },
    eng: { role: "consumer", at: [9.2, 0.2, 2.8, 2.6], view: () => <Node icon={Wrench} title="Table owner" sub="role DATA_ENG" /> },
    gov: { role: "consumer", at: [9.2, 3.2, 2.8, 2.6], view: () => <Node icon={ShieldCheck} title="Schema owner" sub="role GOV_ADMIN" /> },
  },
  wires: [
    { from: "orders", to: "grants" },
    { from: "grants", to: "eng" },
    { from: "grants", to: "gov" },
  ],
  beats: [
    {
      id: "regular",
      label: "Regular schema",
      caption: "In a regular schema, the table's owner can grant SELECT on it to another role.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["eng", "grants", "orders"]; });
        send("eng", "grants", "GRANT SELECT … TO ROLE analyst", { request: true, ms: 800, tone: "sky", arrive: (s) => { s.regular = "ok"; s.nods = ["grants"]; } });
      },
    },
    {
      id: "managed",
      label: "Owner can't grant",
      caption: "In a managed access schema, the same grant from the table's owner is not allowed.",
      run: ({ step, send }) => {
        step(500, (s) => { s.managed = true; s.focus = ["orders"]; s.nods = ["orders"]; });
        send("eng", "grants", "GRANT SELECT … TO ROLE analyst", { request: true, ms: 800, tone: "red", arrive: (s) => { s.owner = "no"; s.shakes = ["eng"]; s.focus = ["eng", "grants"]; } });
      },
    },
    {
      id: "schema-owner",
      label: "Schema owner",
      caption: "The schema owner, GOV_ADMIN, can grant SELECT on ORDERS; grant decisions are centralized in one role.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["gov", "grants", "orders"]; });
        send("gov", "grants", "GRANT SELECT … TO ROLE analyst", { request: true, ms: 800, tone: "sky", arrive: (s) => { s.schema = "ok"; s.nods = ["gov"]; } });
        step(500, (s) => { s.focus = []; });
      },
    },
  ],
});
