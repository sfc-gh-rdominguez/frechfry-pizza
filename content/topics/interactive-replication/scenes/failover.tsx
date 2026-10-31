import { CloudOff, LayoutDashboard, Zap } from "lucide-react";
import { Callout, Node, Partitions, Query } from "@/components/actors";
import type { CellState } from "@/components/actors";
import { defineScene, type Base, type Tone } from "@/lib/engine/scene";
import { RegionTag } from "./region";

// After failover, the replica warehouse resumes on the first query, but its
// cache is cold. Queries are slow until warming completes, which is why the
// docs say to keep the target warehouse running.

type Wh = "suspended" | "resuming" | "warming" | "warm";
type S = Base & { down: boolean; promoted: boolean; wh: Wh; cells: CellState[]; q?: { sec: string; tone: Tone; label: string }; keep: boolean };

const N = 24;
const STATUS: Record<Wh, { label: string; tone: Tone }> = {
  suspended: { label: "suspended", tone: "overlay" },
  resuming: { label: "auto-resume", tone: "yellow" },
  warming: { label: "warming", tone: "yellow" },
  warm: { label: "warm", tone: "green" },
};

export default defineScene<S>({
  id: "rp-failover",
  title: "Failover and cache warming",
  seed: 13,
  grid: { cols: 12, rows: 6.2 },
  init: () => ({ down: false, promoted: false, wh: "suspended", cells: Array(N).fill("idle"), keep: false }),
  actors: {
    pr: { role: "aside", at: [0, 3.4, 3.0, 0.7], view: (s) => <RegionTag name="Region A" role={s.down ? "unavailable" : "primary"} t={s.down ? "red" : "blue"} /> },
    sr: { role: "aside", at: [3.4, 0, 8.6, 0.7], view: (s) => <RegionTag name="Region B" role={s.promoted ? "promoted to primary" : "secondary"} t={s.promoted ? "green" : "mauve"} /> },
    pwh: {
      role: "source",
      at: [0, 4.2, 3.0, 1.9],
      view: (s) => s.down
        ? <Node icon={CloudOff} title="FEED_IWH" sub="region A" t="red" status={{ label: "unreachable", tone: "red" }} />
        : <Node icon={Zap} title="FEED_IWH" sub="region A" t="blue" status={{ label: "warm", tone: "green" }} />,
    },
    app: { role: "consumer", at: [9.9, 4.2, 2.1, 1.9], view: () => <Node icon={LayoutDashboard} title="Feed app" sub="tenant queries" /> },
    swh: {
      role: "flow",
      at: [6.7, 0.9, 2.2, 1.9],
      view: (s) => <Node icon={Zap} title="FEED_IWH" sub="region B replica" t={s.wh === "warm" ? "green" : s.promoted ? "mauve" : "overlay"} status={STATUS[s.wh]} />,
    },
    cache: {
      role: "flow",
      at: [3.4, 0.9, 2.8, 2.7],
      view: (s) => {
        const warm = s.cells.filter((c) => c === "warm").length;
        return <Partitions title="Replica cache" sub="ACTIVITY micro-partitions" cols={8} cells={s.cells.map((state, i) => ({ id: `c${i}`, state }))}
                           legend={["cold", "warm"]} footer={<><b className="mono">{warm}/{N}</b> warm</>} />;
      },
    },
    result: {
      role: "consumer",
      at: [9.5, 0.9, 2.5, 2.9],
      when: (s) => !!s.q,
      view: (s) => <Query title="Tenant feed" sql="WHERE tenant_id = ? LIMIT 50" count={50} note={{ label: `${s.q!.sec} · ${s.q!.label}`, tone: s.q!.tone }} />,
    },
    keep: {
      role: "aside",
      at: [3.4, 4.3, 5.6, 1.7],
      when: (s) => s.keep,
      view: () => <Callout icon={Zap} title="Keep it running" t="green">For consistent performance, the docs require the target warehouse to stay running.</Callout>,
    },
  },
  wires: [
    { from: "pwh", to: "app", when: (s) => !s.promoted },
    { from: "result", to: "app", when: (s) => s.promoted },
    { from: "swh", to: "result", when: (s) => s.promoted },
    { from: "cache", to: "swh" },
  ],
  beats: [
    {
      id: "outage",
      label: "Primary lost",
      caption: "Region A becomes unavailable while the replica warehouse in region B is suspended.",
      run: ({ step }) => {
        step(600, (s) => { s.focus = ["pr", "pwh"]; });
        step(800, (s) => { s.down = true; s.shakes = ["pwh"]; s.focus = ["pr", "pwh", "swh", "cache"]; });
      },
    },
    {
      id: "promote",
      label: "Promote",
      caption: "The secondary failover group in region B is promoted and becomes read-write.",
      run: ({ step }) => { step(900, (s) => { s.promoted = true; s.nods = ["sr", "swh"]; s.focus = ["sr", "swh"]; }); },
    },
    {
      id: "resume",
      label: "First query",
      caption: "The first query auto-resumes the replica warehouse, but its cache is cold and the query is slow.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["app", "result", "swh", "cache"]; s.q = undefined; });
        step(700, (s) => { s.wh = "resuming"; s.cells = Array(N).fill("cold"); s.q = { sec: "…", tone: "overlay", label: "waiting" }; });
        send("swh", "cache", "read cold", { ms: 900, tone: "peach", request: true });
        step(800, (s) => { s.wh = "warming"; s.q = { sec: "slow", tone: "red", label: "cold cache" }; s.shakes = ["result"]; });
      },
    },
    {
      id: "warm",
      label: "Cache warms",
      caption: "As micro-partitions are cached, the same query returns quickly again.",
      run: ({ step }) => {
        for (let k = 1; k <= 4; k++) {
          step(450, (s) => { s.cells = s.cells.map((c, i) => (i < (N / 4) * k ? "warm" : c)); });
        }
        step(700, (s) => { s.wh = "warm"; s.q = { sec: "fast", tone: "green", label: "warm cache" }; s.nods = ["result"]; });
      },
    },
    {
      id: "keep",
      label: "Keep running",
      caption: "Keeping the target warehouse running avoids starting a failover with a cold cache.",
      run: ({ step }) => { step(900, (s) => { s.keep = true; s.focus = ["swh", "cache", "keep"]; }); },
    },
  ],
});
