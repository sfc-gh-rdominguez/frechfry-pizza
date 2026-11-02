// Navigation smoke test: route changes go through a view transition, the
// sidebar follows the section being read, the mobile contents sheet opens and
// closes with the keyboard, and reduced motion skips the transition animation.
// Run against a served static export (`just nav` does this):
//   PORT=4312 bun run start & bun tests/e2e/nav.ts http://localhost:4312 /tmp/nav
import { chromium, type Page } from "playwright";

const [base = "http://localhost:4312", dir = "/tmp/nav"] = process.argv.slice(2);
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? "chrome" });
const errors: string[] = [];
const fail = (m: string) => { errors.push(m); };

async function open(width: number, reducedMotion: "reduce" | "no-preference" = "no-preference") {
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion });
  const p = await ctx.newPage();
  p.on("console", (m) => { if (m.type() === "error") errors.push(`${p.url()}: ${m.text()}`); });
  p.on("pageerror", (e) => errors.push(`${p.url()}: ${e.message}`));
  // Count transitions, and record how long the old page's snapshot animates
  await p.addInitScript(() => {
    const w = window as unknown as { __vt: number; __groups: string[] };
    w.__vt = 0;
    w.__groups = [];
    const start = document.startViewTransition?.bind(document);
    if (start) document.startViewTransition = ((arg: never) => {
      w.__vt++;
      const t = start(arg);
      // Snapshot groups that animate position: only the fixed chrome should
      t.ready.then(() => { w.__groups = document.getAnimations().map((a) => (a.effect as KeyframeEffect).pseudoElement ?? "").filter((e) => e.startsWith("::view-transition-group(")); });
      return t;
    }) as typeof document.startViewTransition;
  });
  return p;
}
const transitions = (p: Page) => p.evaluate(() => (window as unknown as { __vt: number }).__vt);

const TOPIC = "/c/interactive-analytics/interactive-tables/";
const p = await open(1440);
await p.goto(base + "/c/interactive-analytics/");
await p.waitForTimeout(800);
await p.screenshot({ path: `${dir}/category.png`, fullPage: true });

// Sidebar link → topic, through a view transition
await p.locator(`.sidebar a[href="${TOPIC}"]`).click();
await p.waitForURL(`**${TOPIC}`);
await p.waitForTimeout(900);
if ((await transitions(p)) < 1) fail("Navigating from the sidebar did not start a view transition");
if ((await p.locator(".sidebar [aria-current=page]").textContent())?.includes("Interactive tables") !== true) fail("Sidebar does not mark the open topic");
await p.screenshot({ path: `${dir}/topic-top.png` });

// Scrolling into the second section moves the sidebar marker there
const second = p.locator(".companion").nth(1);
await second.scrollIntoViewIfNeeded();
await p.mouse.wheel(0, 300);
await p.waitForTimeout(700);
const secondId = await second.getAttribute("id");
const active = await p.locator(".sidebar .tree-sections a.on").getAttribute("href");
if (active !== `#${secondId}`) fail(`Sidebar active section is ${active}, expected #${secondId}`);
await p.screenshot({ path: `${dir}/topic-part2.png` });

// From deep in a page, the old page fades where it is; nothing slides from the old scroll position
await p.locator(`.sidebar a[href="/c/interactive-analytics/interactive-warehouses/"]`).click();
await p.waitForTimeout(900);
const groups = await p.evaluate(() => (window as unknown as { __groups: string[] }).__groups);
const moving = groups.filter((g) => !/\((nav|rail|sidebar|root)\)$/.test(g));
if (moving.length) fail(`Leaving a scrolled page moved snapshots between positions: ${moving.join(", ")}`);
await p.goBack();
await p.waitForURL(`**${TOPIC}`);
await p.waitForTimeout(900);

// Changing topic from the sidebar while deep in a page: the new topic's section marker appears in place,
// it doesn't fly in from wherever the previous topic's marker was
await p.goto(base + "/c/architecture/three-layers/");
await p.waitForTimeout(800);
await p.locator(".companion").nth(2).scrollIntoViewIfNeeded();
await p.mouse.wheel(0, 300);
await p.waitForTimeout(800);
await p.locator('.sidebar a[href="/c/architecture/life-of-a-query/"]').click();
await p.waitForURL("**/life-of-a-query/");
const tops: number[] = [];
for (let i = 0; i < 25; i++) {
  const box = await p.locator(".sidebar .tree-marker").boundingBox().catch(() => null);
  if (box) tops.push(box.y);
  await p.waitForTimeout(30);
}
const travel = tops.length ? Math.max(...tops) - Math.min(...tops) : 0;
if (!tops.length) fail("No section marker after changing topic from the sidebar");
else if (travel > 6) fail(`The section marker travelled ${Math.round(travel)}px after changing topic; it should appear in place`);
await p.goto(base + TOPIC);
await p.waitForTimeout(900);

// "Up next" goes forward, and the topic just left shows as visited
await p.locator(".pager-next").click();
await p.waitForTimeout(900);
if ((await transitions(p)) < 1) fail("The Up next link did not start a view transition");
if ((await p.locator(`.sidebar li.seen a[href="${TOPIC}"]`).count()) !== 1) fail("The previous topic is not marked as visited");

// Mobile: the contents sheet
const m = await open(390);
await m.goto(base + TOPIC);
await m.waitForTimeout(600);
if (await m.locator(".sidebar").isVisible()) fail("The sidebar should collapse on narrow screens");
await m.locator(".sidebar-toggle").click();
await m.waitForTimeout(500);
if (!(await m.locator(".sheet").isVisible())) fail("The contents sheet did not open");
await m.screenshot({ path: `${dir}/mobile-sheet.png` });
await m.keyboard.press("Escape");
await m.waitForTimeout(400);
if (await m.locator(".sheet").count()) fail("Escape did not close the contents sheet");

// Rail: closed on a topic page, and toggling it there isn't remembered
if (await p.locator("#rail").isVisible()) fail("The rail should start closed on a topic page");
await p.keyboard.press("[");
await p.waitForTimeout(450);
if (!(await p.locator("#rail").isVisible())) fail("[ did not open the rail");
if ((await p.locator('#rail a[aria-current="page"]').textContent())?.includes("Interactive Analytics") !== true) fail("The rail does not mark the current category");
await p.screenshot({ path: `${dir}/rail-topic.png` });
await p.keyboard.press("[");
await p.waitForTimeout(450);

// Elsewhere it's open on a wide screen, follows the reader's choice, and the choice survives a reload
await p.locator(".topic-context a").first().click();
await p.waitForTimeout(800);
if (!(await p.locator("#rail").isVisible())) fail("The rail should open again on a category page");
await p.locator(".rail-toggle").click();
await p.waitForTimeout(450);
await p.reload();
await p.waitForTimeout(500);
if (await p.locator("#rail").isVisible()) fail("The rail did not stay closed after a reload");
await p.locator(".rail-toggle").click();
await p.waitForTimeout(450);
if (!(await p.locator("#rail").isVisible())) fail("The toggle did not open the rail");
await p.screenshot({ path: `${dir}/rail.png` });

// Rail on a phone: starts closed, opens over the page, closes on Escape
if (await m.locator("#rail").isVisible()) fail("The rail should start closed on a narrow screen");
await m.locator(".rail-toggle").click();
await m.waitForTimeout(450);
if (!(await m.locator("#rail").isVisible())) fail("The rail did not open on a narrow screen");
await m.screenshot({ path: `${dir}/mobile-rail.png` });
await m.keyboard.press("Escape");
await m.waitForTimeout(450);
if (await m.locator("#rail").isVisible()) fail("Escape did not close the rail overlay");

// Reduced motion: transitions still happen, but nothing animates
const r = await open(1440, "reduce");
await r.goto(base + "/c/interactive-analytics/");
await r.locator(`.sidebar a[href="${TOPIC}"]`).click();
await r.waitForURL(`**${TOPIC}`);
const animating = await r.evaluate(() => document.getAnimations().filter((a) => a.playState === "running" && (a as CSSAnimation).animationName?.startsWith("page-")).length);
if (animating) fail("Page transition animations ran with reduced motion");

await browser.close();
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
console.log(`nav: ok (screenshots in ${dir})`);
