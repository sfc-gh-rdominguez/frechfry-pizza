// Visual smoke test: scrolls through every beat of every topic (or the topic
// slugs given), screenshots each scene, checks the Download menu and its files,
// and fails on console errors, when scrolling doesn't activate the right beat,
// or when an actor's text doesn't fit its box (see fit.ts).
// Run against a served static export (`just e2e` does this):
//   bunx serve out -l 4310 & bun tests/e2e/shots.ts http://localhost:4310 /tmp/shots [slug…]
import { readdirSync } from "node:fs";
import { chromium } from "playwright";
import { misfits } from "./fit";

const [base = "http://localhost:4310", dir = "/tmp/shots", ...only] = process.argv.slice(2);
const TOPICS = readdirSync("out/c").flatMap((c) =>
  readdirSync(`out/c/${c}`, { withFileTypes: true }).filter((d) => d.isDirectory() && !d.name.startsWith("_")).map((d) => `/c/${c}/${d.name}/`))
  .filter((t) => !only.length || only.some((s) => t.endsWith(`/${s}/`)));
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? "chrome" });
const errors: string[] = [];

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
if (!only.length) {
  for (const path of ["/", "/c/interactive-analytics/", "/c/ingestion/", "/concepts/cdc/"]) {
    await p.goto(base + path);
    await p.waitForTimeout(900);
    await p.screenshot({ path: `${dir}/page${path.replaceAll("/", "_")}.png`, fullPage: true });
  }
}

let n = 0;
for (const TOPIC of TOPICS) {
const slug = TOPIC.split("/").at(-2)!;
await p.goto(base + TOPIC);
await p.waitForTimeout(800);
await p.screenshot({ path: `${dir}/${slug}__top.png` });
const companions = p.locator("section.companion");
const count = await companions.count();
n += count;
for (let i = 0; i < count; i++) {
  const c = companions.nth(i);
  const beats = c.locator(".beat");
  const count = await beats.count();
  for (let b = 0; b < count; b++) {
    await scrollToBeat(p, beats.nth(b));
    await p.waitForTimeout(700);
    await c.locator("figure.scene:not([data-playing])").waitFor({ timeout: 20000 });
    await p.waitForTimeout(450);
    const active = await beats.evaluateAll((els) => els.findIndex((e) => e.classList.contains("on")));
    if (active !== b) errors.push(`${slug} companion ${i + 1}: scrolled to beat ${b + 1} but beat ${active + 1} is active`);
    await c.locator("figure.scene").screenshot({ path: `${dir}/${slug}__scene${i + 1}_beat${b + 1}.png` });
    for (const m of await misfits(c.locator("figure.scene"))) errors.push(`fit: ${slug} scene ${i + 1} beat ${b + 1}: ${m}`);
  }
}
}

// Download menu: opens, lists both formats, and the files exist
await p.goto(base + TOPICS[0]);
const fig = p.locator("section.companion").first().locator("figure.scene");
await fig.scrollIntoViewIfNeeded();
const dl = fig.getByRole("button", { name: "Download" });
if (TOPICS.length && await dl.count()) {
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
await m.goto(base + TOPICS[0]);
await m.waitForTimeout(600);
await m.locator("section.companion").last().locator(".beat").nth(1).scrollIntoViewIfNeeded();
await m.waitForTimeout(1200);
await m.screenshot({ path: `${dir}/mobile_reduced.png` });
const overflow = await m.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
if (overflow > 0) errors.push(`mobile: page is ${overflow}px wider than the viewport`);

await browser.close();
if (errors.length) { console.error("Problems:\n" + [...new Set(errors)].join("\n")); process.exit(1); }
console.log(`ok: ${n} scenes`);
