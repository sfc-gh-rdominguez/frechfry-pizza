import { ArrowDownToLine, BookOpen, Boxes, Cpu, FolderTree, HardDrive, KeyRound, Layers, Workflow, Zap, type LucideIcon } from "lucide-react";

const ICONS: Record<string, LucideIcon> = { Boxes, Cpu, FolderTree, KeyRound, Layers, Zap, ArrowDownToLine, Workflow, HardDrive };

export function CategoryIcon({ name, size = 18 }: { name: string; size?: number }) {
  const Icon = ICONS[name] ?? BookOpen;
  return <Icon size={size} />;
}
