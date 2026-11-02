import { Crown, Database, KeyRound, ShieldCheck, UserCog, Users } from "lucide-react";
import { Callout, Node } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// The system-defined roles: USERADMIN is granted to SECURITYADMIN; SECURITYADMIN
// and SYSADMIN are granted to ACCOUNTADMIN. Recommended: grant the top custom
// role to SYSADMIN so system administrators can manage the objects it owns.

type Stage = "admins" | "account" | "custom" | "public";
type S = Base & { stage: Stage; linked: boolean };

const notes: Record<Stage, [string, string]> = {
  admins: ["Administrator roles", "USERADMIN creates users and roles. SECURITYADMIN holds MANAGE GRANTS and inherits USERADMIN. SYSADMIN creates warehouses and databases."],
  account: ["ACCOUNTADMIN", "Encapsulates SYSADMIN and SECURITYADMIN. It is the top-level role and should be granted only to a limited number of users."],
  custom: ["Custom roles under SYSADMIN", "GRANT ROLE sales_admin TO ROLE sysadmin: SYSADMIN can then manage the objects SALES_ADMIN owns."],
  public: ["PUBLIC and ORGADMIN", "PUBLIC is granted to every user and role. ORGADMIN manages organization-level operations and is not part of this hierarchy."],
};

export default defineScene<S>({
  id: "rh-system",
  title: "The system-defined roles",
  seed: 612,
  grid: { cols: 12, rows: 7.2 },
  init: () => ({ stage: "admins", linked: false }),
  actors: {
    db: { role: "source", at: [0, 0.2, 2.1, 2.2], view: () => <Node icon={Database} title="SALES_DB" sub="database" /> },
    custom: { role: "flow", at: [2.5, 0.2, 2.7, 2.2], view: () => <Node icon={Users} title="SALES_ADMIN" sub="custom role" t="mauve" /> },
    useradmin: { role: "flow", at: [2.5, 2.6, 2.7, 2.2], view: () => <Node icon={UserCog} title="USERADMIN" sub="users and roles" t="teal" /> },
    sysadmin: { role: "flow", at: [5.6, 0.2, 3.2, 2.2], view: () => <Node icon={KeyRound} title="SYSADMIN" sub="objects" t="teal" /> },
    securityadmin: { role: "flow", at: [5.6, 2.6, 3.2, 2.2], view: () => <Node icon={ShieldCheck} title="SECURITYADMIN" sub="MANAGE GRANTS" t="teal" /> },
    accountadmin: { role: "consumer", at: [9.1, 1.4, 2.9, 2.2], view: () => <Node icon={Crown} title="ACCOUNTADMIN" sub="top-level role" t="peach" /> },
    note: {
      role: "aside",
      at: [0, 5.1, 12, 1.9],
      view: (s) => <Callout title={notes[s.stage][0]} t="sky">{notes[s.stage][1]}</Callout>,
    },
  },
  wires: [
    { from: "db", to: "custom", label: "owns" },
    { from: "custom", to: "sysadmin", dashed: true, when: (s) => !s.linked },
    { from: "custom", to: "sysadmin", when: (s) => s.linked },
    { from: "useradmin", to: "securityadmin" },
    { from: "sysadmin", to: "accountadmin" },
    { from: "securityadmin", to: "accountadmin" },
  ],
  beats: [
    {
      id: "admins",
      label: "Admin roles",
      caption: "USERADMIN is granted to SECURITYADMIN; SYSADMIN creates warehouses and databases.",
      run: ({ step }) => { step(800, (s) => { s.stage = "admins"; s.focus = ["useradmin", "securityadmin", "sysadmin", "note"]; }); },
    },
    {
      id: "account",
      label: "ACCOUNTADMIN",
      caption: "SYSADMIN and SECURITYADMIN are both granted to ACCOUNTADMIN, the top-level role.",
      run: ({ step, sendAll }) => {
        step(300, (s) => { s.stage = "account"; s.focus = ["sysadmin", "securityadmin", "accountadmin", "note"]; });
        sendAll([{ from: "sysadmin", to: "accountadmin", label: "SYSADMIN", tone: "teal" }, { from: "securityadmin", to: "accountadmin", label: "SECURITYADMIN", tone: "teal" }], { ms: 800, arrive: (s) => { s.nods = ["accountadmin"]; } });
      },
    },
    {
      id: "custom",
      label: "Custom roles",
      caption: "SALES_ADMIN is granted to SYSADMIN, so system administrators can manage SALES_DB.",
      run: ({ step, send }) => {
        step(300, (s) => { s.stage = "custom"; s.focus = ["db", "custom", "sysadmin", "note"]; });
        send("custom", "sysadmin", "SALES_ADMIN", { ms: 800, tone: "mauve", arrive: (s) => { s.linked = true; s.nods = ["sysadmin"]; } });
      },
    },
    {
      id: "public",
      label: "PUBLIC",
      caption: "PUBLIC is granted to every user and role; ORGADMIN sits outside the hierarchy.",
      run: ({ step }) => {
        step(800, (s) => { s.stage = "public"; s.focus = ["note"]; });
        step(400, (s) => { s.focus = []; });
      },
    },
  ],
});
