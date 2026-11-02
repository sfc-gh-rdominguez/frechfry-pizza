// Contact sheets for review: the last beat of every scene in a screenshot
// folder (from `just e2e`), six to a page, so a whole topic can be read at once.
//   bun tests/e2e/sheets.ts /tmp/vgs-<n> [slug…]
import { readdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";

const [dir, ...only] = process.argv.slice(2);
const last = new Map<string, string>();
for (const f of readdirSync(dir).filter((f) => f.includes("__scene")).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))) {
  if (only.length && !only.some((s) => f.startsWith(`${s}__`))) continue;
  last.set(f.replace(/_beat\d+\.png$/, ""), f);
}
const files = [...last.values()];
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? "chrome" });
const page = await browser.newPage({ viewport: { width: 1812, height: 1000 } });
for (let i = 0; i < files.length; i += 6) {
  const cells = files.slice(i, i + 6).map((f) => `<figure style="margin:0;color:#cdd6f4;font:12px ui-sans-serif"><figcaption>${f}</figcaption><img src="file://${dir}/${f}" style="width:600px"></figure>`);
  writeFileSync(`${dir}/sheet.html`, `<body style="margin:0;padding:4px;background:#11111b;display:grid;grid-template-columns:repeat(3,600px);gap:6px">${cells.join("")}</body>`);
  await page.goto(`file://${dir}/sheet.html`);
  await page.screenshot({ path: `${dir}/sheet-${i / 6 + 1}.png`, fullPage: true });
}
await browser.close();
console.log(`${Math.ceil(files.length / 6)} sheets in ${dir}`);
