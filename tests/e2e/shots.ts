// Visual smoke test: scrolls through every beat of the topic, screenshots each
// scene, checks the Download menu and its files, and fails on console errors.
// Run against a served static export (`just e2e` does this):
//   bunx serve out -l 4310 & bun tests/e2e/shots.ts http://localhost:4310 /tmp/shots
import { chromium } from "playwright";

const [base = "http://localhost:4310", dir = "/tmp/shots"] = process.argv.slice(2);
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? "chrome" });
const errors: string[] = [];
const TOPIC = "/c/interactive-analytics/kafka-streaming-cdc/";

async function page(width: number, opts: { reducedMotion?: "reduce" } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: opts.reducedMotion ?? "no-preference" });
  const p = await ctx.newPage();
  p.on("console", (m) => { if (m.type() === "error") errors.push(`${p.url()}: ${m.text()}`); });
  p.on("pageerror", (e) => errors.push(`${p.url()}: ${e.message}`));
  return p;
}

/** Scrolls a beat to the band where it becomes active. */
async function scrollToBeat(p: Awaited<ReturnType<typeof page>>, beat: ReturnType<Awaited<ReturnType<typeof page>>["locator"]>) {
  const box = (await beat.boundingBox())!;
  await p.mouse.wheel(0, box.y - 900 * 0.42);
}

const p = await page(1440);
for (const path of ["/", "/c/interactive-analytics/", "/c/ingestion/", "/concepts/cdc/"]) {
  await p.goto(base + path);
  await p.waitForTimeout(900);
  await p.screenshot({ path: `${dir}/page${path.replaceAll("/", "_")}.png`, fullPage: true });
}

await p.goto(base + TOPIC);
await p.waitForTimeout(800);
await p.screenshot({ path: `${dir}/topic_top.png` });
const companions = p.locator("section.companion");
const n = await companions.count();
for (let i = 0; i < n; i++) {
  const c = companions.nth(i);
  const beats = c.locator(".beat");
  const count = await beats.count();
  for (let b = 0; b < count; b++) {
    await scrollToBeat(p, beats.nth(b));
    await p.waitForTimeout(4500);
    const active = await beats.evaluateAll((els) => els.findIndex((e) => e.classList.contains("on")));
    if (active !== b) errors.push(`companion ${i + 1}: scrolled to beat ${b + 1} but beat ${active + 1} is active`);
    await c.locator("figure.scene").screenshot({ path: `${dir}/scene${i + 1}_beat${b + 1}.png` });
  }
}

// Download menu: opens, lists both formats, and the files exist
const fig = companions.first().locator("figure.scene");
await fig.scrollIntoViewIfNeeded();
const dl = fig.getByRole("button", { name: "Download" });
if (await dl.count()) {
  await dl.click();
  await p.waitForTimeout(400);
  await fig.screenshot({ path: `${dir}/download_menu.png` });
  for (const href of await fig.locator(".download-menu a").evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).href))) {
    const r = await p.request.head(href);
    if (!r.ok()) errors.push(`download ${href}: HTTP ${r.status()}`);
  }
} else {
  console.log("no downloads in content/downloads.json; run `just downloads`");
}

// Mobile + reduced motion
const m = await page(390, { reducedMotion: "reduce" });
await m.goto(base + TOPIC);
await m.waitForTimeout(600);
await m.locator("section.companion").nth(3).locator(".beat").nth(1).scrollIntoViewIfNeeded();
await m.waitForTimeout(1200);
await m.screenshot({ path: `${dir}/mobile_reduced.png` });
const overflow = await m.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
if (overflow > 0) errors.push(`mobile: page is ${overflow}px wider than the viewport`);

await browser.close();
if (errors.length) { console.error("Problems:\n" + [...new Set(errors)].join("\n")); process.exit(1); }
console.log(`ok: ${n} scenes`);
