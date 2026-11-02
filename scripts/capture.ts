// Records every scene to GIF and MP4 in public/downloads/, and writes
// content/downloads.json so the Download menu knows what exists.
// Needs a built site (out/), Chrome, and ffmpeg. Run via `just downloads`.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";

const base = process.argv[2] ?? "http://localhost:4310";
const only = process.argv.slice(3);
const ids = readdirSync("out/capture").filter((id) => !only.length || only.includes(id));
// The recording is sized to each figure: tall scenes need a taller frame
const W = 1100, MIN_H = 900, MARGIN = 60;
const even = (n: number) => Math.floor(n / 2) * 2;
const manifest: Record<string, { gif: string; mp4: string; gifBytes: number; mp4Bytes: number }> = {};

const browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? "chrome" });
for (const id of ids) {
  const probe = await browser.newPage({ viewport: { width: W, height: MIN_H } });
  await probe.goto(`${base}/capture/${id}/`);
  const tall = (await probe.locator("figure.scene").boundingBox())!;
  await probe.close();
  const H = Math.max(MIN_H, even(Math.ceil(tall.y + tall.height + MARGIN)));
  const dir = mkdtempSync(join(tmpdir(), `capture-${id}-`));
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, recordVideo: { dir, size: { width: W, height: H } } });
  const page = await ctx.newPage();
  const t0 = Date.now();
  await page.goto(`${base}/capture/${id}/`);
  const fig = page.locator("figure.scene");
  await fig.locator("xpath=self::*[@data-started]").waitFor({ timeout: 15000 });
  const start = (Date.now() - t0) / 1000;
  await fig.locator("xpath=self::*[@data-done]").waitFor({ timeout: 180000 });
  const box = (await fig.boundingBox())!;
  const length = (Date.now() - t0) / 1000 - start;
  await ctx.close();
  const video = join(dir, readdirSync(dir).find((f) => f.endsWith(".webm"))!);

  // Even-sized crop to the figure, from the first frame of the first beat
  const crop = `crop=${even(box.width)}:${even(box.height)}:${Math.round(box.x)}:${Math.round(box.y)}`;
  const trim = ["-ss", start.toFixed(2), "-t", length.toFixed(2), "-i", video];
  const mp4 = `public/downloads/${id}.mp4`, gif = `public/downloads/${id}.gif`;
  const ff = (...args: string[]) => execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...args]);
  ff(...trim, "-vf", crop, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "22", "-movflags", "+faststart", mp4);
  ff(...trim, "-vf", `${crop},fps=12,scale=760:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96[p];[b][p]paletteuse=dither=bayer:bayer_scale=4`, gif);
  rmSync(dir, { recursive: true, force: true });

  manifest[id] = { gif: `/downloads/${id}.gif`, mp4: `/downloads/${id}.mp4`, gifBytes: statSync(gif).size, mp4Bytes: statSync(mp4).size };
  console.log(`${id}: ${length.toFixed(1)}s · gif ${(manifest[id].gifBytes / 1e6).toFixed(1)} MB · mp4 ${(manifest[id].mp4Bytes / 1e6).toFixed(1)} MB`);
}
await browser.close();

if (only.length) {
  const prev = JSON.parse(readFileSync("content/downloads.json", "utf8"));
  Object.assign(prev, manifest);
  writeFileSync("content/downloads.json", JSON.stringify(prev, null, 2) + "\n");
} else {
  writeFileSync("content/downloads.json", JSON.stringify(manifest, null, 2) + "\n");
}
