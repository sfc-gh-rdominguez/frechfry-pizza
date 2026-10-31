import { ArrowDownToLine, BookOpen, Boxes, Cpu, FolderTree, HardDrive, Layers, Workflow, Zap, type LucideIcon } from "lucide-react";

const ICONS: Record<string, LucideIcon> = { Boxes, Cpu, FolderTree, Layers, Zap, ArrowDownToLine, Workflow, HardDrive };

export function CategoryIcon({ name, size = 18 }: { name: string; size?: number }) {
  const Icon = ICONS[name] ?? BookOpen;
  return <Icon size={size} />;
}
