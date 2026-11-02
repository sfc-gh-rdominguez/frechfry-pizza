// Fills the download cache by asking a running server for every scene's GIF
// and MP4, a few at a time. Run after a deploy or restart (the cache doesn't
// survive either), so readers don't wait on the first render.
//   bun scripts/warm.ts http://localhost:8080 [scene…]
import { sceneVersions } from "../content/scene-versions";

const [base = "http://localhost:8080", ...only] = process.argv.slice(2);
const scenes = Object.keys(sceneVersions).filter((id) => !only.length || only.includes(id));
const jobs = scenes.flatMap((id) => (["gif", "mp4"] as const).map((f) => ({ id, f })));
let failed = 0;

async function worker() {
  for (let job = jobs.shift(); job; job = jobs.shift()) {
    const t = Date.now();
    const res = await fetch(`${base}/api/downloads/${job.id}/?format=${job.f}`);
    const kb = res.ok ? Math.round((await res.arrayBuffer()).byteLength / 1024) : 0;
    if (!res.ok) failed++;
    console.log(`${job.id}.${job.f}: ${res.ok ? `${kb} KB` : `HTTP ${res.status}`} in ${((Date.now() - t) / 1000).toFixed(1)}s`);
  }
}
// Two at a time, matching the server's own render limit
await Promise.all([worker(), worker()]);
if (failed) { console.error(`${failed} downloads failed`); process.exit(1); }
