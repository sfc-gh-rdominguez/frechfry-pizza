import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { sceneVersions } from "@/content/scene-versions";
import { FORMATS, record, type Format } from "@/lib/render/record";

// GET /api/downloads/<scene>?format=gif|mp4 — the scene's full animation, rendered
// the first time it's asked for and cached on disk under the scene's version, so
// later requests are instant. The cache is disposable: a restart or redeploy
// empties it, and `just warm` fills it again.

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// A long scene takes about 20 s to play through, plus encoding
export const maxDuration = 120;

const CACHE = process.env.DOWNLOAD_CACHE ?? join(process.cwd(), ".cache", "downloads");
const TYPES: Record<Format, string> = { mp4: "video/mp4", gif: "image/gif" };

// Two renders at a time; identical requests in flight share one render
const MAX_RENDERS = 2;
let running = 0;
const waiting: (() => void)[] = [];
const inFlight = new Map<string, Promise<Buffer>>();

async function slot<T>(work: () => Promise<T>): Promise<T> {
  if (running >= MAX_RENDERS) await new Promise<void>((go) => waiting.push(go));
  running++;
  try { return await work(); } finally { running--; waiting.shift()?.(); }
}

async function file(origin: string, scene: string, format: Format): Promise<Buffer> {
  const path = join(CACHE, `${scene}-${sceneVersions[scene]}.${format}`);
  const cached = await readFile(path).catch(() => null);
  if (cached) return cached;
  let pending = inFlight.get(path);
  if (!pending) {
    pending = slot(async () => {
      const bytes = await record(origin, scene, format);
      await mkdir(CACHE, { recursive: true });
      // Write then rename, so a half-written file is never served
      await writeFile(`${path}.${process.pid}.tmp`, bytes);
      await rename(`${path}.${process.pid}.tmp`, path);
      return bytes;
    }).finally(() => inFlight.delete(path));
    inFlight.set(path, pending);
  }
  return pending;
}

export async function GET(req: Request, { params }: { params: Promise<{ scene: string }> }) {
  const { scene } = await params;
  const format = new URL(req.url).searchParams.get("format") as Format | null;
  // Only real scenes and formats, so the cache can't be filled with arbitrary keys
  if (!sceneVersions[scene]) return new Response("Unknown scene", { status: 404 });
  if (!format || !FORMATS.includes(format)) return new Response("format must be gif or mp4", { status: 400 });

  // Record against this server itself, over loopback
  const origin = `http://127.0.0.1:${new URL(req.url).port || process.env.PORT || "3000"}`;
  try {
    const bytes = await file(origin, scene, format);
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": TYPES[format],
        "Content-Length": String(bytes.length),
        "Content-Disposition": `attachment; filename="${scene}.${format}"`,
        "Cache-Control": "public, max-age=86400",
      },
    });
  } catch (e) {
    console.error(`download ${scene}.${format} failed`, e);
    return new Response("The animation couldn't be rendered. Try again in a moment.", { status: 500 });
  }
}
