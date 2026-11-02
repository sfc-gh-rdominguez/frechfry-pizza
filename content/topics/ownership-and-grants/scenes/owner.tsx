import { Database, User, Wrench } from "lucide-react";
import { Checklist, Node } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";
import { item, type Mark } from "./sim";

// The role that creates an object owns it; the owner can grant privileges on
// it and alter it. Names are synthetic.

type S = Base & { created: boolean; own: Mark; sel: Mark; alter: Mark; read: boolean };

export default defineScene<S>({
  id: "og-owner",
  title: "The creating role owns the object",
  seed: 701,
  grid: { cols: 12, rows: 6 },
  init: () => ({ created: false, own: "pending", sel: "pending", alter: "pending", read: false }),
  actors: {
    orders: {
      role: "source",
      at: [0, 1.6, 2.8, 2.6],
      when: (s) => s.created,
      view: () => <Node icon={Database} title="ORDERS" sub="owner: DATA_ENG" />,
    },
    grants: {
      role: "flow",
      at: [3.4, 0.6, 5.2, 4.6],
      view: (s) => (
        <Checklist
          title="Grants on ORDERS"
          sub="checked by cloud services"
          t="sky"
          items={[item("own", "OWNERSHIP → DATA_ENG", s.own), item("sel", "SELECT → ANALYST", s.sel), item("alter", "DATA_ENG: ALTER TABLE", s.alter)]}
        />
      ),
    },
    eng: {
      role: "consumer",
      at: [9.2, 0.2, 2.8, 2.6],
      view: () => <Node icon={Wrench} title="Engineer" sub="primary role DATA_ENG" />,
    },
    analyst: {
      role: "consumer",
      at: [9.2, 3.2, 2.8, 2.6],
      view: (s) => <Node icon={User} title="Analyst" sub="role ANALYST" status={s.read ? { label: "can read", tone: "green" } : undefined} />,
    },
  },
  wires: [
    { from: "orders", to: "grants", when: (s) => s.created },
    { from: "grants", to: "eng" },
    { from: "grants", to: "analyst" },
  ],
  beats: [
    {
      id: "create",
      label: "Create",
      caption: "DATA_ENG creates ORDERS and holds the OWNERSHIP privilege on it.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["eng", "grants"]; });
        send("eng", "grants", "CREATE TABLE orders", { request: true, ms: 800, tone: "sky", arrive: (s) => { s.created = true; s.own = "ok"; s.nods = ["orders"]; s.focus = ["orders", "grants", "eng"]; } });
      },
    },
    {
      id: "grant",
      label: "Owner grants",
      caption: "As owner, DATA_ENG grants SELECT on ORDERS to ANALYST, and the analyst can read it.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["eng", "grants"]; });
        send("eng", "grants", "GRANT SELECT … TO ROLE analyst", { request: true, ms: 800, tone: "sky", arrive: (s) => { s.sel = "ok"; s.nods = ["grants"]; } });
        send("grants", "analyst", "SELECT", { ms: 700, tone: "green", arrive: (s) => { s.read = true; s.focus = ["orders", "grants", "analyst"]; s.nods = ["analyst"]; } });
      },
    },
    {
      id: "control",
      label: "Full control",
      caption: "The owner role has all privileges on ORDERS, so DATA_ENG can also alter it.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["eng", "grants"]; });
        send("eng", "grants", "ALTER TABLE orders …", { request: true, ms: 800, tone: "sky", arrive: (s) => { s.alter = "ok"; s.nods = ["grants"]; } });
        step(500, (s) => { s.focus = []; });
      },
    },
  ],
});
