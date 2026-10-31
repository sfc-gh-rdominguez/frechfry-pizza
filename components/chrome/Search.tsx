"use client";

import { Search as SearchIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { bead, presence } from "@/lib/motion/tokens";

// Site search over a Pagefind index built after `next build` (see package.json
// postbuild). Only pages marked data-pagefind-body are indexed. The index
// doesn't exist under `next dev`, so search says so instead of failing.

type Result = { url: string; title: string; excerpt: string };
type Pagefind = { search(q: string): Promise<{ results: { data(): Promise<{ url: string; meta: { title?: string }; excerpt: string }> }[] }> };

let loading: Promise<Pagefind | null> | null = null;
function pagefind(): Promise<Pagefind | null> {
  // A variable URL keeps the bundler from trying to resolve it at build time
  const url = "/pagefind/pagefind.js";
  loading ??= import(/* webpackIgnore: true */ /* turbopackIgnore: true */ url).catch(() => null);
  return loading;
}

export function Search() {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Result[] | null>(null);
  const [missing, setMissing] = useState(false);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!q.trim()) { setResults(null); return; }
    let live = true;
    const t = setTimeout(async () => {
      const pf = await pagefind();
      if (!live) return;
      if (!pf) { setMissing(true); return; }
      const r = await pf.search(q);
      const data = await Promise.all(r.results.slice(0, 6).map((x) => x.data()));
      if (live) setResults(data.map((d) => ({ url: d.url, title: d.meta.title ?? d.url, excerpt: d.excerpt })));
    }, 120);
    return () => { live = false; clearTimeout(t); };
  }, [q]);

  useEffect(() => {
    const close = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  return (
    <div className="search" ref={box}>
      <label className="search-field">
        <SearchIcon size={14} />
        <input type="search" placeholder="Search" value={q} aria-label="Search the site"
               onFocus={() => { setOpen(true); void pagefind(); }} onChange={(e) => { setQ(e.target.value); setOpen(true); }}
               onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }} />
      </label>
      <AnimatePresence>
        {open && q.trim() && (
          <motion.div className="search-results" variants={bead} {...presence} role="listbox">
            {missing && <p className="dim small">Search is available in the built site (<code>just serve</code>).</p>}
            {results?.length === 0 && <p className="dim small">No results.</p>}
            {results?.map((r) => (
              <Link key={r.url} href={r.url} className="search-hit" onClick={() => setOpen(false)}>
                <strong>{r.title.replace(/ · Snowflake concepts, illustrated$/, "")}</strong>
                {/* Pagefind's excerpt is HTML with <mark> around matches, built from our own pages */}
                <span className="small muted" dangerouslySetInnerHTML={{ __html: r.excerpt }} />
              </Link>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
