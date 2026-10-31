import { Database, Layers, Zap } from "lucide-react";
import { Checklist, Node } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// After creating the view, both it and its base table are added to the
// interactive warehouse. Adding only the view leaves the requirement unmet.

type S = Base & { mv: boolean; attached: string[]; warm: Record<string, number>; served: boolean };

const ok = (s: S, id: string) => s.attached.includes(id);

export default defineScene<S>({
  id: "mv-attach",
  title: "Adding the view and its base table",
  seed: 72,
  grid: { cols: 12, rows: 6.6 },
  init: () => ({ mv: false, attached: [], warm: { mv: 0, orders: 0 }, served: false }),
  actors: {
    iwh: {
      role: "consumer",
      at: [7.2, 1.0, 4.8, 2.8],
      view: (s) => (
        <Node icon={Zap} title="interactive_demo" sub="interactive warehouse" t={s.served ? "blue" : undefined}
              status={{ label: `${s.attached.length} attached tables`, tone: s.attached.length === 2 ? "green" : "overlay" }}
              badges={s.attached.length ? s.attached.map((a) => ({ label: a === "mv" ? "mv_order_summary" : "orders", tone: "teal" as const })) : undefined} />
      ),
    },
    mv: {
      role: "flow",
      at: [3.6, 0, 2.8, 2.0],
      when: (s) => s.mv,
      view: (s) => <Node icon={Layers} title="mv_order_summary" sub="interactive MV" t={ok(s, "mv") ? "teal" : undefined} meter={{ value: s.warm.mv, label: "cache", tone: "teal" }} />,
    },
    orders: {
      role: "source",
      at: [0, 2.4, 2.8, 2.0],
      view: (s) => <Node icon={Database} title="orders" sub="interactive table (base)" t={ok(s, "orders") ? "teal" : undefined} meter={{ value: s.warm.orders, label: "cache", tone: "teal" }} />,
    },
    req: {
      role: "aside",
      at: [0, 4.8, 12, 1.8],
      when: (s) => s.mv,
      view: (s) => (
        <Checklist title="Required" sub="ALTER WAREHOUSE … ADD TABLES"
                   items={[
                     { id: "mv", mark: ok(s, "mv") ? "added" : "missing", label: "the materialized view", tone: ok(s, "mv") ? "green" : "yellow" },
                     { id: "base", mark: ok(s, "orders") ? "added" : "missing", label: "its base table", tone: ok(s, "orders") ? "green" : "yellow" },
                   ]} />
      ),
    },
  },
  wires: [
    { from: "orders", to: "mv", label: "base of", dashed: true, when: (s) => s.mv },
    { from: "mv", to: "iwh", when: (s) => s.mv },
    { from: "orders", to: "iwh" },
  ],
  beats: [
    {
      id: "create",
      label: "Create the view",
      caption: "The interactive materialized view exists, but neither it nor its base table is attached.",
      run: ({ step }) => { step(1000, (s) => { s.mv = true; s.focus = ["mv", "orders", "req"]; s.nods = ["mv"]; }); },
    },
    {
      id: "partial",
      label: "View only",
      caption: "Adding only the view leaves the base-table requirement unmet.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["iwh", "mv", "req"]; });
        send("iwh", "mv", "ADD TABLES (mv)", { request: true, ms: 800, arrive: (s) => { s.attached.push("mv"); } });
        for (const w of [0.4, 0.8, 1]) step(300, (s) => { s.warm.mv = w; });
        step(500, (s) => { s.shakes = ["req"]; });
      },
    },
    {
      id: "both",
      label: "Both added",
      caption: "With the base table added as well, both objects are attached and warming.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["iwh", "orders", "req"]; });
        send("iwh", "orders", "ADD TABLES (orders)", { request: true, ms: 800, arrive: (s) => { s.attached.push("orders"); } });
        for (const w of [0.3, 0.6, 1]) step(300, (s) => { s.warm.orders = w; });
        step(400, (s) => { s.nods = ["req"]; });
      },
    },
    {
      id: "served",
      label: "Serving",
      caption: "Queries on the interactive warehouse read the view from a warm cache.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = []; s.served = true; });
        send("iwh", "mv", "SELECT", { request: true, ms: 800, tone: "blue", arrive: (s) => { s.nods = ["mv"]; } });
      },
    },
  ],
});
