import { Database, LayoutDashboard, Scale, Zap } from "lucide-react";
import { Callout, Node } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// A running warehouse caches table data it has read; suspending drops that
// cache, so the first queries after a resume read from storage again.

type Cache = "empty" | "warm" | "dropped" | "rebuilding";
type S = Base & { wh: "running" | "suspended"; cache: Cache; from: "" | "cache" | "storage"; trade: boolean };

const CTONE = { empty: "overlay", warm: "green", dropped: "red", rebuilding: "yellow" } as const;

export default defineScene<S>({
  id: "wb-cache",
  title: "Suspending and the warehouse cache",
  seed: 314,
  grid: { cols: 12, rows: 6.4 },
  init: () => ({ wh: "running", cache: "empty", from: "", trade: false }),
  actors: {
    table: { role: "source", at: [0, 0.2, 2.8, 2.4], view: () => <Node icon={Database} title="ORDERS" sub="table in storage" /> },
    wh: {
      role: "flow",
      at: [3.6, 0.2, 4.4, 2.4],
      view: (s) => <Node icon={Zap} title="REPORT_WH" sub={s.wh} t={s.wh === "running" ? "blue" : undefined}
                         badges={[{ label: `cache ${s.cache}`, tone: CTONE[s.cache] }]} />,
    },
    dash: {
      role: "consumer",
      at: [8.8, 0.2, 3.2, 2.4],
      view: (s) => <Node icon={LayoutDashboard} title="Dashboard" sub="repeated reports"
                         status={s.from ? { label: s.from === "cache" ? "read from cache" : "read from storage", tone: s.from === "cache" ? "green" : "yellow" } : undefined} />,
    },
    trade: {
      role: "aside",
      at: [0, 3.4, 12, 2.6],
      when: (s) => s.trade,
      view: () => <Callout icon={Scale} title="Suspend or keep running" t="sky">Suspending saves credits; staying up keeps the cache for later queries.</Callout>,
    },
  },
  wires: [
    { from: "table", to: "wh" },
    { from: "wh", to: "dash" },
  ],
  beats: [
    {
      id: "warm",
      label: "Warm cache",
      caption: "While running, the warehouse caches the table data it reads, and later queries can read from that cache.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["table", "wh", "dash"]; });
        send("table", "wh", "data", { ms: 600, arrive: (s) => { s.cache = "warm"; } });
        send("wh", "dash", "rows", { ms: 500, tone: "green" });
        send("dash", "wh", "SELECT", { request: true, ms: 500 });
        send("wh", "dash", "rows", { ms: 450, tone: "green", arrive: (s) => { s.from = "cache"; s.nods = ["wh"]; } });
      },
    },
    {
      id: "suspend",
      label: "Suspend",
      caption: "Suspending the warehouse drops its cache.",
      run: ({ step }) => { step(900, (s) => { s.wh = "suspended"; s.cache = "dropped"; s.from = ""; s.focus = ["wh"]; s.shakes = ["wh"]; }); },
    },
    {
      id: "resume",
      label: "After resume",
      caption: "After a resume, the first queries read from storage again while the cache is rebuilt.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["table", "wh", "dash"]; });
        send("dash", "wh", "SELECT", { request: true, ms: 550, arrive: (s) => { s.wh = "running"; s.cache = "rebuilding"; } });
        send("table", "wh", "data", { ms: 650 });
        send("wh", "dash", "rows", { ms: 500, tone: "green", arrive: (s) => { s.from = "storage"; } });
      },
    },
    {
      id: "trade",
      label: "Trade-off",
      caption: "Choosing when to suspend weighs the credits saved against the cache kept for later queries.",
      run: ({ step }) => { step(900, (s) => { s.trade = true; s.focus = ["wh", "trade"]; }); },
    },
  ],
});
