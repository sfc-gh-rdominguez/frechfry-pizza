import { KeyRound, User } from "lucide-react";
import { Checklist, Node } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";
import { item } from "./sim";

// USE SECONDARY ROLES ALL | NONE | list. ALL is re-evaluated per statement;
// privileges granted directly to the user count only with ALL.

type Mode = "ALL" | "LIST" | "NONE";
type S = Base & { mode: Mode; loaderGranted: boolean };

const on = (s: S, r: "FIN_READ" | "LOADER" | "USER") =>
  s.mode === "ALL" ? (r === "LOADER" ? s.loaderGranted : true) : s.mode === "LIST" ? r === "FIN_READ" : false;

export default defineScene<S>({
  id: "sr-modes",
  title: "ALL, a list, or NONE",
  seed: 803,
  grid: { cols: 12, rows: 6.6 },
  init: () => ({ mode: "ALL", loaderGranted: false }),
  actors: {
    granted: {
      role: "source",
      at: [0, 0.6, 4.2, 4.6],
      view: (s) => (
        <Checklist
          title="Granted to user"
          sub="besides primary ANALYST"
          t="mauve"
          items={[
            item("f", "Role FIN_READ", "ok"),
            item("l", s.loaderGranted ? "Role LOADER (new grant)" : "Role LOADER: not yet", s.loaderGranted ? "ok" : "pending"),
            item("u", "SELECT on DRAFTS, direct", "ok"),
          ]}
        />
      ),
    },
    active: {
      role: "flow",
      at: [4.8, 0.6, 4, 4.6],
      view: (s) => (
        <Checklist
          title="Active secondary"
          sub={`USE SECONDARY ROLES ${s.mode === "LIST" ? "fin_read" : s.mode}`}
          t="sky"
          items={[
            item("f", "FIN_READ", on(s, "FIN_READ") ? "ok" : "pending"),
            item("l", "LOADER", on(s, "LOADER") ? "ok" : "pending"),
            item("u", "Direct user grants", on(s, "USER") ? "ok" : "pending"),
          ]}
        />
      ),
    },
    user: { role: "consumer", at: [9.4, 1.4, 2.6, 2.6], view: () => <Node icon={User} title="Analyst" sub="user session" /> },
    primary: { role: "aside", at: [9.4, 4.4, 2.6, 2.1], view: () => <Node icon={KeyRound} title="ANALYST" sub="primary" /> },
  },
  wires: [
    { from: "granted", to: "active" },
    { from: "active", to: "user" },
  ],
  beats: [
    {
      id: "all",
      label: "ALL",
      caption: "With ALL, every role granted to the user is active, together with privileges granted directly to the user.",
      run: ({ step }) => {
        step(700, (s) => { s.mode = "ALL"; s.focus = ["granted", "active"]; s.nods = ["active"]; });
      },
    },
    {
      id: "reeval",
      label: "Per statement",
      caption: "LOADER is granted mid-session and is active for the next statement without reissuing the command.",
      run: ({ step }) => {
        step(600, (s) => { s.loaderGranted = true; s.focus = ["granted"]; s.nods = ["granted"]; });
        step(600, (s) => { s.focus = ["granted", "active"]; s.nods = ["active"]; });
      },
    },
    {
      id: "list",
      label: "Named roles",
      caption: "Naming FIN_READ activates only that role; direct user grants are no longer considered.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["user", "active"]; });
        send("user", "active", "USE SECONDARY ROLES fin_read", { request: true, ms: 800, tone: "sky", arrive: (s) => { s.mode = "LIST"; s.nods = ["active"]; } });
      },
    },
    {
      id: "none",
      label: "NONE",
      caption: "With NONE, the primary role alone authorizes every statement.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["user", "active"]; });
        send("user", "active", "USE SECONDARY ROLES NONE", { request: true, ms: 800, tone: "sky", arrive: (s) => { s.mode = "NONE"; s.focus = ["active", "primary"]; s.nods = ["primary"]; } });
        step(500, (s) => { s.focus = []; });
      },
    },
  ],
});
