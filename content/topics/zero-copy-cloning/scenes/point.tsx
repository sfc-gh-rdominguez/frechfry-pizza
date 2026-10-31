import { Copy, Database, User } from "lucide-react";
import { Callout, Node, Timeline } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// Cloning with Time Travel: after a bad UPDATE, a clone created BEFORE that
// statement holds the table as it was. The clone takes its data from the
// chosen point but its name, structure and other metadata as described in the
// docs. Minutes are illustrative.

type Phase = "start" | "bad" | "cloned" | "limits";
type S = Base & { phase: Phase };

export default defineScene<S>({
  id: "cln-point",
  title: "Cloning at a point in time",
  seed: 402,
  grid: { cols: 12, rows: 6.8 },
  init: () => ({ phase: "start" }),
  actors: {
    orders: {
      role: "source",
      at: [0, 0.2, 3.0, 2.4],
      view: (s) => <Node icon={Database} title="ORDERS" sub="permanent table" status={s.phase === "start" ? undefined : { label: "bad UPDATE", tone: "red" }} />,
    },
    fix: {
      role: "flow",
      at: [4.4, 0.2, 3.2, 2.4],
      when: (s) => s.phase === "cloned" || s.phase === "limits",
      view: () => <Node icon={Copy} title="ORDERS_FIX" sub="before the UPDATE" t="green" />,
    },
    analyst: { role: "consumer", at: [9.4, 0.2, 2.6, 2.4], view: () => <Node icon={User} title="Analyst" sub="compares the two" /> },
    axis: {
      role: "aside",
      at: [0, 3.1, 12, 1.7],
      view: (s) => (
        <Timeline title="ORDERS, last hour" span={60} unit="min" cursor={60}
                  ticks={s.phase === "start" ? [] : [{ at: 40, label: "bad UPDATE", tone: "red" }, ...(s.phase === "bad" ? [] : [{ at: 39.5, label: "BEFORE", tone: "green" as const }])]}
                  bands={[{ from: 0, to: 60, label: "within the retention period", tone: "blue" }]} />
      ),
    },
    note: {
      role: "aside",
      at: [0, 5.1, 12, 1.5],
      when: (s) => s.phase === "limits",
      view: () => <Callout title="The clone fails" t="peach">if the point is outside the retention period · if the table didn't exist at that point</Callout>,
    },
  },
  wires: [
    { from: "orders", to: "fix", when: (s) => s.phase === "cloned" || s.phase === "limits" },
    { from: "fix", to: "analyst", when: (s) => s.phase === "cloned" || s.phase === "limits" },
  ],
  beats: [
    {
      id: "bad",
      label: "Bad update",
      caption: "Twenty minutes ago, an UPDATE with a wrong filter changed rows in ORDERS.",
      run: ({ step }) => {
        step(300, (s) => { s.focus = ["orders"]; });
        step(900, (s) => { s.phase = "bad"; s.shakes = ["orders"]; s.focus = ["orders", "axis"]; });
      },
    },
    {
      id: "before",
      label: "Clone BEFORE",
      caption: "A clone created BEFORE the UPDATE statement holds ORDERS as it was just before that statement.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["analyst", "orders"]; });
        send("analyst", "orders", "CLONE … BEFORE", { request: true, ms: 800 });
        step(200, (s) => { s.phase = "cloned"; s.focus = ["orders", "fix", "axis"]; });
        send("orders", "fix", "earlier data", { ms: 700, tone: "green", arrive: (s) => { s.nods = ["fix"]; } });
        send("fix", "analyst", "rows", { ms: 600, tone: "green" });
      },
    },
    {
      id: "limits",
      label: "Limits",
      caption: "Cloning at a point outside the retention period, or before the table existed, returns an error.",
      run: ({ step }) => {
        step(900, (s) => { s.phase = "limits"; s.focus = ["axis", "note"]; });
        step(500, (s) => { s.focus = []; });
      },
    },
  ],
});
