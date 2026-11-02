import type { ChecklistItem } from "@/components/actors";

export type Mark = "pending" | "ok" | "no";

export const item = (id: string, label: string, m: Mark): ChecklistItem => ({
  id,
  label,
  mark: m === "ok" ? "✓" : m === "no" ? "✕" : "·",
  tone: m === "ok" ? "green" : m === "no" ? "red" : undefined,
  dim: m === "pending",
});
