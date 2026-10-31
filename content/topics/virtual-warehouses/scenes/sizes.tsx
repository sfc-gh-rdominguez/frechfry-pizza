import { Layers } from "lucide-react";
import { Callout, Table } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// The size ladder from the warehouse overview (Gen1 standard warehouses):
// credits per hour double with each size. A reference table, no data flow.

const SIZES: [string, number][] = [
  ["X-Small", 1], ["Small", 2], ["Medium", 4], ["Large", 8], ["X-Large", 16],
  ["2X-Large", 32], ["3X-Large", 64], ["4X-Large", 128], ["5X-Large", 256], ["6X-Large", 512],
];

type Mark = "none" | "xs" | "all" | "big";
type S = Base & { mark: Mark; perCluster: boolean };

const rows = (s: S, from: number) => SIZES.slice(from, from + 5).map(([size, c], j) => {
  const i = from + j;
  const on = s.mark === "all" || (s.mark === "xs" && i === 0) || (s.mark === "big" && i >= 8);
  return { id: size, cells: [size, String(c)], t: on ? ("blue" as const) : undefined, ghost: s.mark === "big" && i < 8, note: i === 0 && s.mark === "xs" ? "default" : undefined };
});

export default defineScene<S>({
  id: "vw-sizes",
  title: "Warehouse sizes and credits per hour",
  seed: 302,
  grid: { cols: 12, rows: 6.4 },
  // A reference table; nothing produces or consumes data here.
  layout: "aside-only",
  init: () => ({ mark: "none", perCluster: false }),
  actors: {
    small: { role: "aside", at: [0, 0, 4.2, 6.2], view: (s) => <Table title="Sizes" sub="Gen1 standard" columns={["size", "credits / hour"]} rows={rows(s, 0)} /> },
    large: { role: "aside", at: [4.6, 0, 4.2, 6.2], view: (s) => <Table title="Larger sizes" sub="Gen1 standard" columns={["size", "credits / hour"]} rows={rows(s, 5)} /> },
    note: {
      role: "aside",
      at: [9.2, 0, 2.8, 3.6],
      when: (s) => s.perCluster,
      view: () => <Callout icon={Layers} title="Per cluster" t="sky">Size is the compute available to each cluster in the warehouse.</Callout>,
    },
  },
  wires: [],
  beats: [
    {
      id: "xsmall",
      label: "X-Small",
      caption: "X-Small, the smallest size, is the default for CREATE WAREHOUSE and bills 1 credit per hour.",
      run: ({ step }) => { step(900, (s) => { s.mark = "xs"; s.focus = ["small"]; }); },
    },
    {
      id: "double",
      label: "Each step doubles",
      caption: "Each larger size doubles the credits billed per full hour of running.",
      run: ({ step }) => { step(900, (s) => { s.mark = "all"; s.focus = ["small", "large"]; }); },
    },
    {
      id: "cluster",
      label: "Per cluster",
      caption: "The size sets the compute resources per cluster, so a warehouse with more clusters multiplies it.",
      run: ({ step }) => { step(900, (s) => { s.perCluster = true; s.focus = ["note"]; s.nods = ["note"]; }); },
    },
    {
      id: "largest",
      label: "Largest sizes",
      caption: "5X-Large and 6X-Large are the largest sizes, and their availability depends on the cloud platform.",
      run: ({ step }) => { step(900, (s) => { s.mark = "big"; s.focus = ["large"]; }); },
    },
  ],
});
