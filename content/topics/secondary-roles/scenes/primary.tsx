import { KeyRound, User } from "lucide-react";
import { Checklist, Node } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";
import { item } from "./sim";

// A session has exactly one primary role. USE ROLE switches it to another role
// granted to the user; a role not granted to the user can't be used.

type S = Base & { primary: "ANALYST" | "LOADER"; started: boolean; denied: boolean };

export default defineScene<S>({
  id: "sr-primary",
  title: "The primary role",
  seed: 801,
  grid: { cols: 12, rows: 6 },
  init: () => ({ primary: "ANALYST", started: false, denied: false }),
  actors: {
    granted: {
      role: "source",
      at: [0, 0.8, 3.6, 4.2],
      view: (s) => (
        <Checklist
          title="Granted to user"
          sub="account roles"
          t="mauve"
          items={[item("a", "ANALYST (default)", "ok"), item("l", "LOADER", "ok"), item("x", "SYSADMIN: not granted", s.denied ? "no" : "pending")]}
        />
      ),
    },
    session: {
      role: "flow",
      at: [4.4, 1.4, 3.8, 3],
      when: (s) => s.started,
      view: (s) => <Node icon={KeyRound} title="Primary role" sub="exactly one per session" t="sky" badges={[{ label: s.primary, tone: "blue" }]} />,
    },
    user: {
      role: "consumer",
      at: [9.2, 1.6, 2.8, 2.6],
      view: (s) => <Node icon={User} title="Analyst" sub="user session" status={s.denied ? { label: "error", tone: "red" } : s.started ? { label: "signed in", tone: "blue" } : undefined} />,
    },
  },
  wires: [
    { from: "granted", to: "session", when: (s) => s.started },
    { from: "session", to: "user", when: (s) => s.started },
  ],
  beats: [
    {
      id: "start",
      label: "Session start",
      caption: "The session starts with the user's default role, ANALYST, as its primary role.",
      run: ({ step }) => {
        step(400, (s) => { s.focus = ["user", "granted"]; });
        step(700, (s) => { s.started = true; s.focus = ["granted", "session", "user"]; s.nods = ["session"]; });
      },
    },
    {
      id: "use-role",
      label: "USE ROLE",
      caption: "USE ROLE LOADER replaces ANALYST as the primary role; there is still only one.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["user", "session"]; });
        send("user", "session", "USE ROLE loader", { request: true, ms: 800, tone: "sky", arrive: (s) => { s.primary = "LOADER"; s.nods = ["session"]; } });
      },
    },
    {
      id: "not-granted",
      label: "Not granted",
      caption: "USE ROLE SYSADMIN fails because that role has not been granted to the user.",
      run: ({ step, send }) => {
        step(300, (s) => { s.focus = ["user", "session", "granted"]; });
        send("user", "session", "USE ROLE sysadmin", { request: true, ms: 800, tone: "red", arrive: (s) => { s.denied = true; s.shakes = ["user"]; } });
        step(500, (s) => { s.focus = []; });
      },
    },
  ],
});
