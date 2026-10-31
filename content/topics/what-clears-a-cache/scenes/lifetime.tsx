import { Archive, Database, User } from "lucide-react";
import { Node, Timeline } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// A persisted result expires 24 hours after it was produced or last reused.
// Each reuse resets the 24 hours, up to 31 days from the first execution;
// after that the result is purged and the next run persists a new one.

type Band = { from: number; to: number; label: string; tone?: "green" | "teal" | "peach" | "overlay"; lane?: number };
type S = Base & { bands: Band[]; ticks: { at: number; label: string; tone?: "green" | "peach" | "blue" }[]; cursor: number; status: "none" | "kept" | "purged" | "new" };

export default defineScene<S>({
  id: "cc-life",
  title: "How long a persisted result lasts",
  seed: 501,
  grid: { cols: 12, rows: 6.2 },
  init: () => ({ bands: [], ticks: [], cursor: 0, status: "none" }),
  actors: {
    table: { role: "source", at: [0, 0.2, 2.4, 2.4], view: () => <Node icon={Database} title="ORDERS" sub="unchanged" /> },
    result: {
      role: "flow",
      at: [4.4, 0.2, 3.2, 2.4],
      view: (s) => <Node icon={Archive} title="Persisted result" sub="SUM of orders"
        status={{ none: { label: "none yet", tone: "overlay" as const }, kept: { label: "kept", tone: "green" as const }, purged: { label: "purged", tone: "peach" as const }, new: { label: "new result", tone: "blue" as const } }[s.status]} />,
    },
    user: { role: "consumer", at: [9.6, 0.2, 2.4, 2.4], view: () => <Node icon={User} title="Analyst" sub="same query" /> },
    time: {
      role: "aside",
      at: [0, 3.2, 12, 2.8],
      view: (s) => <Timeline title="Days since the query first ran" span={38} unit="days" cursor={s.cursor}
        ticks={[{ at: 31, label: "31", tone: "peach" }, ...s.ticks]} bands={s.bands} />,
    },
  },
  wires: [{ from: "table", to: "result" }, { from: "result", to: "user" }],
  beats: [
    {
      id: "first",
      label: "First run",
      caption: "The first run persists the result, which expires after 24 hours unless it is reused.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["table", "result"]; });
        send("table", "result", "result", { ms: 600, tone: "green", arrive: (s) => { s.status = "kept"; s.bands = [{ from: 0, to: 1, label: "24 h", tone: "green" }]; s.cursor = 0; } });
        send("result", "user", "result", { ms: 450, tone: "green" });
      },
    },
    {
      id: "reset",
      label: "Reuse resets",
      caption: "Each reuse resets the 24-hour period, so a result reused every day stays available.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["result", "user", "time"]; });
        send("user", "result", "same query", { request: true, ms: 550 });
        send("result", "user", "reused", { ms: 450, tone: "green", arrive: (s) => {
          s.cursor = 12; s.ticks = [{ at: 12, label: "reused daily", tone: "green" }];
          s.bands = [{ from: 0, to: 13, label: "kept: each reuse adds 24 h", tone: "green" }]; s.nods = ["result"];
        } });
      },
    },
    {
      id: "limit",
      label: "31 days",
      caption: "Resets stop at 31 days from the first run, and then the result is purged even if it is still being reused.",
      run: ({ step }) => {
        step(900, (s) => { s.cursor = 31; s.status = "purged"; s.focus = ["result", "time"];
          s.bands = [{ from: 0, to: 31, label: "kept, at most 31 days", tone: "green" }]; s.shakes = ["result"]; });
      },
    },
    {
      id: "new",
      label: "New result",
      caption: "The next time the query is submitted, a new result is generated and persisted.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["table", "result", "user"]; });
        send("user", "result", "same query", { request: true, ms: 550 });
        send("table", "result", "executed", { ms: 600, arrive: (s) => { s.status = "new"; s.cursor = 32;
          s.bands = [...s.bands, { from: 32, to: 33, label: "24 h", tone: "teal", lane: 1 }]; } });
        send("result", "user", "result", { ms: 450, tone: "green", arrive: (s) => { s.focus = []; } });
      },
    },
  ],
});
