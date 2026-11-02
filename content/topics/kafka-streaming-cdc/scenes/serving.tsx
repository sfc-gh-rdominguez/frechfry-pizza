import { Database, LayoutDashboard, Receipt, Warehouse, Zap } from "lucide-react";
import { Callout, Node, Query } from "@/components/actors";
import { defineScene, type Base, type Tone } from "@/lib/engine/scene";

// Serving: an interactive warehouse keeps the table's working set warm and
// answers selective queries fast. Anything that runs past 5 seconds is
// re-run, transparently, on a fallback warehouse. The billing rules shape
// how you operate it.

type Q = { title: string; sql: string; rows: number; note: { label: string; tone: Tone } };
type S = Base & { cache: number; iwh: "cold" | "warming" | "warm" | "busy"; fallback: boolean; q?: Q; billing: boolean };

const IWH_STATUS: Record<S["iwh"], { label: string; tone: Tone }> = {
  cold: { label: "cold cache", tone: "overlay" },
  warming: { label: "warming", tone: "yellow" },
  warm: { label: "warm", tone: "green" },
  busy: { label: "past 5s", tone: "red" },
};

export default defineScene<S>({
  id: "serving",
  title: "Serving from an interactive warehouse",
  seed: 6,
  grid: { cols: 12, rows: 7.5 },
  init: () => ({ cache: 0, iwh: "cold", fallback: false, billing: false }),
  actors: {
    app: { role: "consumer", at: [7.2, 0.2, 4.8, 1.9], view: () => <Node icon={LayoutDashboard} title="Customer app" sub="per-tenant views" /> },
    iwh: {
      role: "flow",
      at: [3.5, 0.2, 3.0, 3.9],
      view: (s) => (
        <Node icon={Zap} title="Interactive warehouse" sub="STATEMENT_TIMEOUT 5s (fixed)" t={s.iwh === "busy" ? "red" : s.iwh === "warm" ? "blue" : undefined}
              status={IWH_STATUS[s.iwh]} meter={{ value: s.cache, label: "cache", tone: "teal" }} />
      ),
    },
    fallback: {
      role: "flow",
      at: [3.5, 4.4, 3.0, 2.8],
      view: (s) => <Node icon={Warehouse} title="Fallback warehouse" sub="standard, for long queries" t={s.fallback ? "peach" : undefined}
                         status={s.fallback ? { label: "re-running", tone: "peach" } : undefined} />,
    },
    table: {
      role: "source",
      at: [0, 0.2, 2.8, 3.8],
      view: () => <Node icon={Database} title="AUDIT_EVENTS" sub="CLUSTER BY (tenant_id, event_hour)" badges={[{ label: "Interactive" }, { label: "CDC", tone: "mauve" }]} />,
    },
    result: {
      role: "consumer",
      at: [7.2, 2.3, 4.8, 2.5],
      when: (s) => !!s.q,
      view: (s) => <Query title={s.q!.title} sql={s.q!.sql} count={s.q!.rows} note={s.q!.note} />,
    },
    billing: {
      role: "aside",
      at: [7.2, 5.0, 4.8, 2.5],
      when: (s) => s.billing,
      view: () => (
        <Callout icon={Receipt} title="Billing: 1-hour minimum per resume" t="peach">
          The minimum AUTO_SUSPEND is 24 hours. Suspend the warehouse explicitly when it is not needed.
        </Callout>
      ),
    },
  },
  wires: [
    { from: "table", to: "iwh" },
    { from: "iwh", to: "app" },
    { from: "iwh", to: "fallback", dashed: true },
    { from: "table", to: "fallback", dashed: true },
  ],
  beats: [
    {
      id: "warm",
      label: "Warm the cache",
      caption: "Associating the table with the warehouse starts warming its cache.",
      run: ({ step }) => {
        step(500, (s) => { s.iwh = "warming"; s.focus = ["iwh", "table"]; });
        for (const c of [0.25, 0.5, 0.75, 1]) step(450, (s) => { s.cache = c; });
        step(600, (s) => { s.iwh = "warm"; s.nods = ["iwh"]; });
      },
    },
    {
      id: "selective",
      label: "A selective query",
      caption: "A query filtered on tenant and time range completes within the 5-second limit.",
      run: ({ send, step }) => {
        step(400, (s) => { s.focus = ["app", "iwh", "table", "result"]; });
        send("app", "iwh", "tenant t-104, last hour", { ms: 800, request: true });
        send("iwh", "table", "prune", { ms: 600, request: true, tone: "teal" });
        step(700, (s) => {
          s.q = { title: "Tenant feed", sql: "WHERE tenant_id = ? AND event_ts > … LIMIT 50", rows: 50, note: { label: "interactive warehouse", tone: "green" } };
          s.nods = ["result"];
        });
      },
    },
    {
      id: "broad",
      label: "A broad query",
      caption: "A query across all tenants exceeds 5 seconds and is re-run on the fallback warehouse.",
      run: ({ send, step }) => {
        step(400, (s) => { s.focus = ["app", "iwh", "fallback", "result"]; s.q = undefined; });
        send("app", "iwh", "all tenants, 90 days", { ms: 800, request: true, tone: "peach" });
        step(1200, (s) => { s.iwh = "busy"; s.shakes = ["iwh"]; });
        send("iwh", "fallback", "retry", { ms: 700, tone: "peach", arrive: (s) => { s.iwh = "warm"; s.fallback = true; } });
        send("fallback", "table", "scan", { ms: 700, request: true, tone: "peach" });
        step(800, (s) => {
          s.q = { title: "Org-wide report", sql: "GROUP BY tenant_id … 90 days", rows: 1240, note: { label: "answered via fallback", tone: "peach" } };
          s.fallback = false;
        });
      },
    },
    {
      id: "billing",
      label: "Billing",
      caption: "Each resume bills at least one hour, and the minimum auto-suspend is 24 hours.",
      run: ({ step }) => { step(900, (s) => { s.billing = true; s.focus = ["iwh", "billing"]; }); },
    },
  ],
});
