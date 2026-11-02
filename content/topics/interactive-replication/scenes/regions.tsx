import { CircleHelp, Database, MapPin, Zap } from "lucide-react";
import { Callout, Node } from "@/components/actors";
import { defineScene, type Base, type Tone } from "@/lib/engine/scene";
import { RegionTag } from "./region";

// Replicating an interactive warehouse assumes the target region supports
// interactive warehouses. Snowflake does not check this, so the operator
// checks the cloud availability list before choosing a target.

type Check = "unchecked" | "unknown" | "listed";
type S = Base & { sent: boolean; check: Check; warn: boolean };

const STATUS: Record<Check, { label: string; tone: Tone } | undefined> = {
  unchecked: undefined,
  unknown: { label: "support not validated", tone: "red" },
  listed: { label: "on availability list", tone: "green" },
};

export default defineScene<S>({
  id: "rp-regions",
  title: "Target region support",
  seed: 12,
  grid: { cols: 12, rows: 7.5 },
  init: () => ({ sent: false, check: "unchecked", warn: false }),
  actors: {
    pr: { role: "aside", at: [0, 0, 6.4, 0.9], view: () => <RegionTag name="Source region" role="primary" t="blue" /> },
    sr: { role: "aside", at: [7.6, 0, 4.4, 0.9], view: (s) => <RegionTag name="Target region" role="secondary" t={s.check === "listed" ? "green" : s.check === "unknown" ? "red" : "mauve"} /> },
    pwh: { role: "source", at: [3.4, 1.2, 3.0, 2.6], view: () => <Node icon={Zap} title="FEED_IWH" sub="interactive warehouse" status={{ label: "running", tone: "green" }} /> },
    ptable: { role: "source", at: [0, 1.2, 2.8, 2.6], view: () => <Node icon={Database} title="ACTIVITY" sub="interactive table" /> },
    swh: {
      role: "consumer",
      at: [7.6, 1.2, 4.4, 2.6],
      view: (s) => <Node icon={Zap} title="FEED_IWH" sub={s.sent ? "replicated definition" : "—"} t={s.check === "unknown" ? "red" : s.check === "listed" ? "green" : s.sent ? "mauve" : "overlay"}
                         status={STATUS[s.check]} />,
    },
    list: {
      role: "aside",
      at: [7.6, 4.1, 4.4, 3.3],
      when: (s) => s.check === "listed",
      view: () => (
        <Node icon={MapPin} title="Cloud availability" sub="regions supporting interactive" t="green"
              badges={[{ label: "AWS: listed regions" }, { label: "GCP: listed regions" }, { label: "Azure: all", tone: "sky" }]} />
      ),
    },
    warn: {
      role: "aside",
      at: [3.4, 4.1, 3.8, 3.3],
      when: (s) => s.warn,
      view: () => <Callout icon={CircleHelp} title="Not validated" t="red">Snowflake does not check the target region.</Callout>,
    },
  },
  wires: [
    { from: "pwh", to: "swh", dashed: true },
    { from: "ptable", to: "pwh" },
  ],
  beats: [
    {
      id: "replicate",
      label: "Replicate",
      caption: "The interactive warehouse is replicated to an account in another region.",
      run: ({ send, step }) => {
        step(300, (s) => { s.focus = ["pwh", "swh", "pr", "sr"]; });
        send("pwh", "swh", "warehouse", { ms: 1100, tone: "teal", arrive: (s) => { s.sent = true; s.nods = ["swh"]; } });
      },
    },
    {
      id: "assume",
      label: "An assumption",
      caption: "Replication assumes the target region supports interactive warehouses, and Snowflake does not validate it.",
      run: ({ step }) => {
        step(700, (s) => { s.check = "unknown"; s.warn = true; s.shakes = ["swh"]; s.focus = ["swh", "warn", "sr"]; });
      },
    },
    {
      id: "check",
      label: "Check the list",
      caption: "The target region is confirmed against the cloud availability list before replication.",
      run: ({ step }) => {
        step(500, (s) => { s.warn = false; s.focus = ["swh", "list", "sr"]; });
        step(800, (s) => { s.check = "listed"; s.nods = ["swh"]; });
      },
    },
  ],
});
