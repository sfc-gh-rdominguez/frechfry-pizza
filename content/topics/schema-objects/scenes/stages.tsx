import { Cloud, Database, FileText, Inbox, User } from "lucide-react";
import { Node } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// Stages hold (internal) or reference (external) data files for loading.
// Every user and table has an internal stage; named stages are schema
// objects. COPY INTO loads staged files into a table. Names are synthetic.

type S = Base & { staged: boolean; kinds: boolean; external: boolean; loaded: boolean };

export default defineScene<S>({
  id: "so-stages",
  title: "Stages",
  seed: 312,
  grid: { cols: 12, rows: 6.6 },
  init: () => ({ staged: false, kinds: false, external: false, loaded: false }),
  actors: {
    local: { role: "source", at: [0, 0.3, 2.4, 2.6], view: () => <Node icon={FileText} title="Local files" sub="orders.csv" /> },
    bucket: { role: "source", at: [0, 3.7, 2.4, 2.6], when: (s) => s.external, view: () => <Node icon={Cloud} title="S3 bucket" sub="outside Snowflake" /> },
    internal: {
      role: "flow",
      at: [3.0, 0.1, 3.7, 3.4],
      view: (s) => (
        <Node icon={Inbox} title="Internal stage" sub={s.kinds ? "user, table or named" : "@LOAD_STG"}
              badges={s.kinds ? [{ label: "@~" }, { label: "@%ORDERS" }, { label: "@LOAD_STG" }] : undefined}
              status={s.staged ? { label: "files staged", tone: "blue" } : undefined} />
      ),
    },
    external: {
      role: "flow",
      at: [3.0, 3.9, 3.7, 2.6],
      when: (s) => s.external,
      view: () => <Node icon={Cloud} title="External stage" sub="@S3_STG → bucket" t="sky" />,
    },
    orders: {
      role: "flow",
      at: [7.2, 1.8, 2.3, 2.8],
      view: (s) => <Node icon={Database} title="ORDERS" sub="table" status={s.loaded ? { label: "loaded", tone: "green" } : undefined} />,
    },
    analyst: { role: "consumer", at: [9.9, 1.8, 2.1, 2.8], view: (s) => <Node icon={User} title="Analyst" sub="queries ORDERS" status={s.loaded ? { label: "rows", tone: "green" } : undefined} /> },
  },
  wires: [
    { from: "local", to: "internal" },
    { from: "bucket", to: "external", when: (s) => s.external },
    { from: "internal", to: "orders" },
    { from: "external", to: "orders", when: (s) => s.external },
    { from: "orders", to: "analyst" },
  ],
  beats: [
    {
      id: "put",
      label: "PUT",
      caption: "PUT uploads local files to the internal stage LOAD_STG, where Snowflake stores them.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["local", "internal"]; });
        send("local", "internal", "PUT orders.csv", { ms: 800, arrive: (s) => { s.staged = true; s.nods = ["internal"]; } });
      },
    },
    {
      id: "kinds",
      label: "Internal kinds",
      caption: "Internal stages come in three kinds: each user's stage, each table's stage, and named stages.",
      run: ({ step }) => { step(900, (s) => { s.kinds = true; s.focus = ["internal"]; s.nods = ["internal"]; }); },
    },
    {
      id: "external",
      label: "External",
      caption: "An external stage references files that stay in a cloud storage location outside Snowflake.",
      run: ({ step }) => { step(900, (s) => { s.external = true; s.focus = ["bucket", "external"]; s.nods = ["external"]; }); },
    },
    {
      id: "copy",
      label: "COPY INTO",
      caption: "COPY INTO loads the staged files into ORDERS, which the analyst can then query.",
      run: ({ step, sendAll, send }) => {
        step(300, (s) => { s.focus = ["internal", "external", "orders"]; });
        sendAll([{ from: "internal", to: "orders", label: "COPY INTO" }, { from: "external", to: "orders", label: "COPY INTO" }], { ms: 800, arrive: (s) => { s.loaded = true; s.nods = ["orders"]; } });
        send("orders", "analyst", "rows", { ms: 600, arrive: (s) => { s.focus = ["orders", "analyst"]; } });
        step(400, (s) => { s.focus = []; });
      },
    },
  ],
});
