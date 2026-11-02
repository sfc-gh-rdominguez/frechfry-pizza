import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import ffmpeg from "@ffmpeg-installer/ffmpeg";
import puppeteer, { type Browser } from "puppeteer-core";

// Records one scene's /capture page to MP4 or GIF. Chrome and ffmpeg come from
// npm packages (Snowflake App Runtime installs nothing else), unless a local
// Chrome is available, which is what development uses.

const run = promisify(execFile);
export type Format = "mp4" | "gif";
export const FORMATS: Format[] = ["mp4", "gif"];

const W = 1100, MIN_H = 900, MARGIN = 60;
const even = (n: number) => Math.floor(n / 2) * 2;

const LOCAL_CHROME = [
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
];

let browser: Promise<Browser> | undefined;

/** One browser for the life of the server; a new page per recording. */
function chrome(): Promise<Browser> {
  browser ??= (async () => {
    const local = process.env.CHROME_PATH ?? LOCAL_CHROME.find((p) => existsSync(p));
    if (local) return puppeteer.launch({ executablePath: local, headless: true });
    const { default: chromium } = await import("@sparticuz/chromium");
    return puppeteer.launch({ executablePath: await chromium.executablePath(), args: chromium.args, headless: true });
  })().catch((e) => { browser = undefined; throw e; });
  return browser;
}

/**
 * Plays the scene's capture page from its first beat to its last and returns the
 * encoded file. `base` is the server's own origin. Takes as long as the scene does.
 */
export async function record(base: string, scene: string, format: Format): Promise<Buffer> {
  const dir = await mkdtemp(join(tmpdir(), `scene-${scene}-`));
  const page = await (await chrome()).newPage();
  try {
    // Size the viewport to the figure, so tall scenes fit in the frame
    await page.setViewport({ width: W, height: MIN_H });
    await page.goto(`${base}/capture/${scene}/`, { waitUntil: "networkidle0" });
    const probe = (await (await page.$("figure.scene"))!.boundingBox())!;
    await page.setViewport({ width: W, height: Math.max(MIN_H, even(Math.ceil(probe.y + probe.height + MARGIN))) });
    await page.reload({ waitUntil: "networkidle0" });
    const box = (await (await page.$("figure.scene"))!.boundingBox())!;
    const crop = { x: Math.round(box.x), y: Math.round(box.y), width: even(box.width), height: even(box.height) };

    const raw = join(dir, "raw.webm");
    const recorder = await page.screencast({ path: raw as `${string}.webm`, crop, ffmpegPath: ffmpeg.path });
    const t0 = Date.now();
    await page.waitForSelector("figure.scene[data-started]", { timeout: 15_000 });
    const start = (Date.now() - t0) / 1000;
    await page.waitForSelector("figure.scene[data-done]", { timeout: 180_000 });
    const length = (Date.now() - t0) / 1000 - start;
    await recorder.stop();

    // Trim to the first beat, then encode: the same settings the static files used
    const out = join(dir, `out.${format}`);
    const trim = ["-ss", start.toFixed(2), "-t", length.toFixed(2), "-i", raw];
    const args = format === "mp4"
      ? [...trim, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "22", "-movflags", "+faststart", out]
      : [...trim, "-vf", "fps=12,scale=760:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96[p];[b][p]paletteuse=dither=bayer:bayer_scale=4", out];
    await run(ffmpeg.path, ["-y", "-loglevel", "error", ...args], { maxBuffer: 64 * 1024 * 1024 });
    return await readFile(out);
  } finally {
    await page.close().catch(() => {});
    await rm(dir, { recursive: true, force: true });
  }
}
