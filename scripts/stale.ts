// Lists topics whose grounding docs were last read more than N days ago (default 60).
// Usage: bun scripts/stale.ts [days]
import { topics } from "@/lib/content/graph";

const days = Number(process.argv[2] ?? 60);
const now = Date.now();
let stale = 0;
for (const t of topics) {
  for (const g of t.grounded) {
    const age = Math.floor((now - Date.parse(g.read)) / 86_400_000);
    if (age > days) { stale++; console.log(`${t.slug}: "${g.title}" read ${age} days ago (${g.url})`); }
  }
}
console.log(stale ? `${stale} doc reads older than ${days} days` : `All grounding read within ${days} days`);
