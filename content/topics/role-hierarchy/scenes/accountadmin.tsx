import { Checklist, type ChecklistItem } from "@/components/actors";
import { defineScene, type Base } from "@/lib/engine/scene";

// The documented precautions for ACCOUNTADMIN, revealed one group at a time.
// No data moves, so the scene is aside-only.

type S = Base & { shown: number };

const all: ChecklistItem[] = [
  { id: "few", mark: "1", label: "Grant it to a limited number of users, at least two" },
  { id: "mfa", mark: "2", label: "Require MFA for every user with ACCOUNTADMIN" },
  { id: "default", mark: "3", label: "Not the default role; create objects with other roles" },
  { id: "scripts", mark: "4", label: "Use another role for automated scripts" },
  { id: "super", mark: "5", label: "Not a superuser: it needs privileges like any role" },
];

export default defineScene<S>({
  id: "rh-accountadmin",
  title: "Using ACCOUNTADMIN with care",
  seed: 613,
  grid: { cols: 12, rows: 5.6 },
  layout: "aside-only",
  init: () => ({ shown: 0 }),
  actors: {
    list: {
      role: "aside",
      at: [1, 0.2, 10, 5.2],
      view: (s) => <Checklist title="ACCOUNTADMIN precautions" sub="from the access control best practices" items={all.map((it, i) => ({ ...it, dim: i >= s.shown, tone: i < s.shown ? "peach" : undefined }))} t="peach" />,
    },
  },
  beats: [
    {
      id: "assign",
      label: "Who holds it",
      caption: "ACCOUNTADMIN goes to a few users, at least two, each required to use MFA.",
      run: ({ step }) => { step(800, (s) => { s.shown = 2; }); },
    },
    {
      id: "objects",
      label: "Not for objects",
      caption: "Objects and scripts use roles under SYSADMIN, and ACCOUNTADMIN is never a default role.",
      run: ({ step }) => { step(800, (s) => { s.shown = 4; }); },
    },
    {
      id: "superuser",
      label: "Not a superuser",
      caption: "ACCOUNTADMIN reaches objects only through privileges held in its hierarchy.",
      run: ({ step }) => { step(800, (s) => { s.shown = 5; }); },
    },
  ],
});
