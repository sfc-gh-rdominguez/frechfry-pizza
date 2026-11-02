// Visual smoke test: scrolls through every beat of every topic (or the topic
// slugs given), screenshots each scene, checks the Download menu and its files,
// and fails on console errors, when scrolling doesn't activate the right beat,
// or when an actor's text doesn't fit its box (see fit.ts).
// Run against a served static export (`just e2e` does this):
//   PORT=4310 bun run start & bun tests/e2e/shots.ts http://localhost:4310 /tmp/shots [slug…]
import { readdirSync, readFileSync } from "node:fs";
import { chromium } from "playwright";
import { misfits } from "./fit";

const [base = "http://localhost:4310", dir = "/tmp/shots", ...only] = process.argv.slice(2);
// Every topic's URL, from its meta.ts (the server has no out/ folder to list)
const TOPICS = readdirSync("content/topics", { withFileTypes: true }).filter((d) => d.isDirectory())
  .map((d) => `/c/${readFileSync(`content/topics/${d.name}/meta.ts`, "utf8").match(/category: "([^"]+)"/)![1]}/${d.name}/`)
  .sort()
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

// Download menu: opens, lists both formats, and the server renders a real file on demand
await p.goto(base + TOPICS[0]);
const fig = p.locator("section.companion").first().locator("figure.scene");
await fig.scrollIntoViewIfNeeded();
await fig.getByRole("button", { name: "Download" }).click();
await p.waitForTimeout(400);
await fig.screenshot({ path: `${dir}/download_menu.png` });
const formats = await fig.locator(".download-menu [role=menuitem]").count();
if (formats !== 2) errors.push(`download menu lists ${formats} formats, expected GIF and MP4`);
const sceneId = await fig.evaluate((f) => f.closest("section")!.id);
const gif = await p.request.get(`${base}/api/downloads/${sceneId}/?format=gif`, { timeout: 120_000 });
const head = new TextDecoder().decode((await gif.body()).subarray(0, 6));
if (!gif.ok() || head !== "GIF89a") errors.push(`download ${sceneId}.gif: HTTP ${gif.status()}, starts "${head}"`);
const bad = await p.request.get(`${base}/api/downloads/not-a-scene/?format=gif`);
if (bad.status() !== 404) errors.push(`download of an unknown scene returned HTTP ${bad.status()}, expected 404`);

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
