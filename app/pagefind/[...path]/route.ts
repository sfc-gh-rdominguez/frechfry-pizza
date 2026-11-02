import { createIndex } from "pagefind";
import { categories, categoryHref, conceptHref, concepts, topicHref, topics } from "@/lib/content/graph";

// GET /pagefind/* — the site's search index, built in memory with Pagefind's Node
// API from this server's own rendered pages, so search works under `next dev`
// as well as in production. Only content marked data-pagefind-body is indexed.
// Production builds it once; development rebuilds it when it's a minute old, so
// edits show up in search without restarting.

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STALE_MS = process.env.NODE_ENV === "production" ? Infinity : 60_000;
const TYPES: Record<string, string> = {
  js: "text/javascript", css: "text/css", json: "application/json", wasm: "application/wasm",
};

type Built = { at: number; files: Map<string, Uint8Array> };
let built: Promise<Built> | undefined;

const pages = () => ["/", ...categories.map(categoryHref), ...topics.map(topicHref), ...concepts.map(conceptHref)];

async function build(origin: string): Promise<Built> {
  const { index, errors } = await createIndex({});
  if (!index) throw new Error(`pagefind: ${errors.join("; ")}`);
  for (const url of pages()) {
    const res = await fetch(origin + url);
    if (res.ok) await index.addHTMLFile({ url, content: await res.text() });
  }
  const out = await index.getFiles();
  await index.deleteIndex();
  return { at: Date.now(), files: new Map(out.files.map((f) => [f.path, f.content])) };
}

function current(origin: string): Promise<Built> {
  const prev = built;
  const fresh = prev?.then((b) => Date.now() - b.at < STALE_MS).catch(() => false);
  built = (async () => ((await fresh) ? prev! : build(origin)))();
  built.catch(() => { built = undefined; });
  return built;
}

export async function GET(req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const path = (await params).path.join("/");
  // Index this server over loopback; its own pages are the source
  const origin = `http://127.0.0.1:${new URL(req.url).port || process.env.PORT || "3000"}`;
  const { files } = await current(origin);
  const body = files.get(path);
  if (!body) return new Response("Not found", { status: 404 });
  const ext = path.split(".").pop() ?? "";
  return new Response(new Uint8Array(body), {
    headers: { "Content-Type": TYPES[ext] ?? "application/octet-stream", "Cache-Control": STALE_MS === Infinity ? "public, max-age=3600" : "no-store" },
  });
}
