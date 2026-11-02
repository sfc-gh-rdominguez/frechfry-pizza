import { Database, Shield, Wrench } from "lucide-react";
import { Checklist, Node } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";
import { item, type Mark } from "./sim";

// GRANT OWNERSHIP moves OWNERSHIP to a new role. If outbound grants exist on
// the object, the statement must COPY or REVOKE them, or it fails.

type Owner = "DATA_ENG" | "PLATFORM";
type S = Base & { owner: Owner; stmt: Mark; sel: "old" | "copied" | "revoked" };

const selLabel = (s: S) =>
  s.sel === "old" ? "SELECT → ANALYST (by DATA_ENG)" : s.sel === "copied" ? "SELECT → ANALYST (by PLATFORM)" : "SELECT → ANALYST revoked";

export default defineScene<S>({
  id: "og-transfer",
  title: "Transferring ownership",
  seed: 702,
  grid: { cols: 12, rows: 6 },
  init: () => ({ owner: "DATA_ENG", stmt: "pending", sel: "old" }),
  actors: {
    orders: { role: "source", at: [0, 1.6, 2.8, 2.6], view: (s) => <Node icon={Database} title="ORDERS" sub={`owner: ${s.owner}`} /> },
    grants: {
      role: "flow",
      at: [3.4, 0.6, 5.2, 4.6],
      view: (s) => (
        <Checklist
          title="Grants on ORDERS"
          sub="outbound privileges"
          t="sky"
          items={[
            item("own", `OWNERSHIP → ${s.owner}`, "ok"),
            item("sel", selLabel(s), s.sel === "revoked" ? "no" : "ok"),
            item("stmt", s.stmt === "no" ? "Transfer failed" : "GRANT OWNERSHIP", s.stmt),
          ]}
        />
      ),
    },
    eng: { role: "consumer", at: [9.2, 0.2, 2.8, 2.6], view: () => <Node icon={Wrench} title="Old owner" sub="role DATA_ENG" /> },
    platform: {
      role: "consumer",
      at: [9.2, 3.2, 2.8, 2.6],
      view: (s) => <Node icon={Shield} title="New owner" sub="role PLATFORM" status={s.owner === "PLATFORM" ? { label: "owns ORDERS", tone: "green" } : undefined} />,
    },
  },
  wires: [
    { from: "orders", to: "grants" },
    { from: "grants", to: "eng" },
    { from: "grants", to: "platform" },
  ],
  beats: [
    {
      id: "blocked",
      label: "Blocked",
      caption: "With an outbound SELECT grant on ORDERS and neither option given, GRANT OWNERSHIP fails.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["eng", "grants"]; });
        send("eng", "grants", "GRANT OWNERSHIP … TO ROLE platform", { request: true, ms: 900, tone: "red", arrive: (s) => { s.stmt = "no"; s.shakes = ["grants"]; } });
      },
    },
    {
      id: "copy",
      label: "Copy grants",
      caption: "With COPY CURRENT GRANTS, PLATFORM owns ORDERS and is now the grantor of the copied SELECT grant.",
      run: ({ step, send }) => {
        step(300, (s) => { s.stmt = "pending"; s.focus = ["eng", "grants"]; });
        send("eng", "grants", "… COPY CURRENT GRANTS", { request: true, ms: 900, tone: "sky", arrive: (s) => { s.stmt = "ok"; s.sel = "copied"; s.nods = ["grants"]; } });
        send("grants", "platform", "OWNERSHIP", { ms: 700, tone: "green", arrive: (s) => { s.owner = "PLATFORM"; s.focus = ["orders", "grants", "platform"]; s.nods = ["platform"]; } });
      },
    },
    {
      id: "revoke",
      label: "Revoke grants",
      caption: "With REVOKE CURRENT GRANTS instead, the SELECT grant is removed and must be granted again.",
      run: ({ step, send }) => {
        step(400, (s) => { s.owner = "DATA_ENG"; s.sel = "old"; s.stmt = "pending"; s.focus = ["eng", "grants"]; });
        send("eng", "grants", "… REVOKE CURRENT GRANTS", { request: true, ms: 900, tone: "sky", arrive: (s) => { s.stmt = "ok"; s.sel = "revoked"; s.nods = ["grants"]; } });
        send("grants", "platform", "OWNERSHIP", { ms: 700, tone: "green", arrive: (s) => { s.owner = "PLATFORM"; s.focus = []; } });
      },
    },
  ],
});
