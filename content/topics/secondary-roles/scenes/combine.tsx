import { Database, Table2, User } from "lucide-react";
import { Checklist, Node } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";
import { item, type Mark } from "./sim";

// With secondary roles active, a statement can use the combined privileges of
// the primary and secondary roles. CREATE statements are authorized by the
// primary role only, and the new object is owned by the primary role.

type S = Base & { secondary: boolean; joinA: Mark; joinB: Mark; create: Mark; created: boolean };

export default defineScene<S>({
  id: "sr-combine",
  title: "Combining primary and secondary roles",
  seed: 802,
  grid: { cols: 12, rows: 7.2 },
  init: () => ({ secondary: false, joinA: "pending", joinB: "pending", create: "pending", created: false }),
  actors: {
    orders: { role: "source", at: [0, 0, 3.0, 2.3], view: () => <Node icon={Database} title="ORDERS" sub="SALES_DB · ANALYST" /> },
    targets: { role: "source", at: [0, 2.5, 3.0, 2.3], view: () => <Node icon={Database} title="TARGETS" sub="FINANCE_DB · FIN_READ" /> },
    newt: {
      role: "source",
      at: [0, 5.0, 3.0, 2.1],
      when: (s) => s.created,
      view: () => <Node icon={Table2} title="SUMMARY" sub="owner: ANALYST" />,
    },
    auth: {
      role: "flow",
      at: [3.6, 0.6, 5, 4.8],
      view: (s) => (
        <Checklist
          title="Authorization"
          sub={s.secondary ? "primary + secondary roles" : "primary role only"}
          t="sky"
          items={[
            item("a", "SELECT on ORDERS (ANALYST)", s.joinA),
            item("b", "SELECT on TARGETS (FIN_READ)", s.joinB),
            item("c", "CREATE TABLE (primary only)", s.create),
          ]}
        />
      ),
    },
    user: {
      role: "consumer",
      at: [9.2, 1.6, 2.8, 2.8],
      view: (s) => <Node icon={User} title="Analyst" sub="primary ANALYST" badges={s.secondary ? [{ label: "secondary: ALL", tone: "mauve" }] : undefined} />,
    },
  },
  wires: [
    { from: "orders", to: "auth" },
    { from: "targets", to: "auth" },
    { from: "auth", to: "user" },
  ],
  beats: [
    {
      id: "primary-only",
      label: "Primary only",
      caption: "A join of ORDERS and TARGETS fails: ANALYST has no SELECT on TARGETS.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["user", "auth"]; });
        send("user", "auth", "SELECT … JOIN targets", { request: true, ms: 800, tone: "red", arrive: (s) => { s.joinA = "ok"; s.joinB = "no"; s.shakes = ["user"]; s.focus = ["orders", "targets", "auth", "user"]; } });
      },
    },
    {
      id: "secondary",
      label: "Secondary roles",
      caption: "With secondary roles ALL, FIN_READ's grant on TARGETS also counts and the join runs.",
      run: ({ step, send, sendAll }) => {
        step(400, (s) => { s.secondary = true; s.joinA = "pending"; s.joinB = "pending"; s.focus = ["user"]; s.nods = ["user"]; });
        send("user", "auth", "SELECT … JOIN targets", { request: true, ms: 800, tone: "sky", arrive: (s) => { s.joinA = "ok"; s.joinB = "ok"; s.nods = ["auth"]; } });
        sendAll([{ from: "orders", to: "auth", label: "rows" }, { from: "targets", to: "auth", label: "rows" }], { ms: 600 });
        send("auth", "user", "joined rows", { ms: 600, tone: "green", arrive: (s) => { s.focus = ["orders", "targets", "auth", "user"]; } });
      },
    },
    {
      id: "create",
      label: "CREATE",
      caption: "CREATE TABLE is authorized by the primary role, and ANALYST owns the new table.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["user", "auth"]; });
        send("user", "auth", "CREATE TABLE summary", { request: true, ms: 800, tone: "sky", arrive: (s) => { s.create = "ok"; s.created = true; s.nods = ["newt"]; s.focus = ["auth", "newt", "user"]; } });
        step(500, (s) => { s.focus = []; });
      },
    },
  ],
});
