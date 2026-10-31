import { ArrowDownToLine, BookOpen, HardDrive, Workflow, Zap, type LucideIcon } from "lucide-react";

const ICONS: Record<string, LucideIcon> = { Zap, ArrowDownToLine, Workflow, HardDrive };

export function CategoryIcon({ name, size = 18 }: { name: string; size?: number }) {
  const Icon = ICONS[name] ?? BookOpen;
  return <Icon size={size} />;
}
