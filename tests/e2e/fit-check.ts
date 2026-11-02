// Text-fit check only: scrolls through every beat of the given topics and
// prints each actor whose text doesn't fit its box (see fit.ts). No
// screenshots, no build: point it at `just dev` while editing scenes.
//   bun tests/e2e/fit-check.ts http://localhost:3000 <slug> [<slug>…]
import { chromium } from "playwright";
import { misfits } from "./fit";

const [base = "http://localhost:3000", ...slugs] = process.argv.slice(2);
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? "chrome" });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const found = new Set<string>();
for (const slug of slugs) {
  const meta = (await import(`../../content/topics/${slug}/meta.ts`).catch(() => ({}))).meta as { category: string } | undefined;
  if (!meta) { console.error(`unknown topic ${slug}`); process.exit(2); }
  // A page that fails to render has nothing to measure: that's a failure, not a pass
  const res = await page.goto(`${base}/c/${meta.category}/${slug}/`, { waitUntil: "networkidle" });
  if (!res?.ok()) { found.add(`${slug}: page returned HTTP ${res?.status()} (does the dev server show an error?)`); continue; }
  await page.waitForTimeout(800);
  const companions = page.locator("section.companion");
  if (!(await companions.count())) { found.add(`${slug}: no scenes on the page`); continue; }
  for (let i = 0; i < await companions.count(); i++) {
    const beats = companions.nth(i).locator(".beat");
    for (let b = 0; b < await beats.count(); b++) {
      const box = (await beats.nth(b).boundingBox())!;
      await page.mouse.wheel(0, box.y - 900 * 0.42);
      await page.waitForTimeout(700);
      await companions.nth(i).locator("figure.scene:not([data-playing])").waitFor({ timeout: 20000 });
      await page.waitForTimeout(450);
      const fig = companions.nth(i).locator("figure.scene");
      if (!(await fig.locator(".slot[data-actor]").count())) found.add(`${slug} scene ${i + 1}: no actors rendered`);
      for (const m of await misfits(fig)) found.add(`${slug} scene ${i + 1}: ${m}`);
    }
  }
}
await browser.close();
console.log(found.size ? [...found].join("\n") : `fit: ok (${slugs.join(", ")})`);
process.exit(found.size ? 1 : 0);
