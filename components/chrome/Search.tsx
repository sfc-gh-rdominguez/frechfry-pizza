"use client";

import { BookOpen, CornerDownLeft, FolderTree, Hash, Search as SearchIcon, SearchX } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { bead, presence } from "@/lib/motion/tokens";

// Site search over the Pagefind index served by app/pagefind (built from the
// server's own pages; only content marked data-pagefind-body is indexed). Each
// page tags itself with what it is and where it lives (data-pagefind-meta), so a
// result can say "Topic · Fundamentals › Storage". The results float over the
// page, anchored under the field with fixed positioning, because the rail the
// field sits in scrolls and would clip them otherwise.

type Kind = "Topic" | "Concept" | "Category";
type Result = { url: string; title: string; kind?: Kind; where?: string; excerpt: string };
type Hit = { url: string; meta: { title?: string; kind?: Kind; where?: string }; excerpt: string };
type Pagefind = { search(q: string): Promise<{ results: { data(): Promise<Hit> }[] }> };
type State = { phase: "idle" } | { phase: "searching" } | { phase: "done"; results: Result[]; total: number } | { phase: "unavailable" };

const KIND_ICON = { Topic: BookOpen, Concept: Hash, Category: FolderTree } as const;
const SHOWN = 6;

let loading: Promise<Pagefind | null> | null = null;
function pagefind(): Promise<Pagefind | null> {
  // A variable URL keeps the bundler from trying to resolve it at build time
  const url = "/pagefind/pagefind.js";
  loading ??= import(/* webpackIgnore: true */ /* turbopackIgnore: true */ url).catch(() => { loading = null; return null; });
  return loading;
}

export function Search() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [state, setState] = useState<State>({ phase: "idle" });
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLLabelElement>(null);
  const [place, setPlace] = useState<CSSProperties>({});

  // Keep the results under the field as the rail scrolls or the window resizes
  useLayoutEffect(() => {
    if (!open) return;
    const at = () => {
      const r = field.current?.getBoundingClientRect();
      if (r) setPlace({ top: r.bottom + 6, left: r.left, width: Math.min(440, window.innerWidth - r.left - 16) });
    };
    at();
    window.addEventListener("resize", at);
    document.addEventListener("scroll", at, true);
    return () => { window.removeEventListener("resize", at); document.removeEventListener("scroll", at, true); };
  }, [open, q]);

  useEffect(() => {
    if (!q.trim()) { setState({ phase: "idle" }); return; }
    let live = true;
    setState((s) => (s.phase === "done" ? s : { phase: "searching" }));
    const t = setTimeout(async () => {
      const pf = await pagefind();
      if (!live) return;
      if (!pf) { setState({ phase: "unavailable" }); return; }
      const r = await pf.search(q);
      const data = await Promise.all(r.results.slice(0, SHOWN).map((x) => x.data()));
      if (!live) return;
      setActive(0);
      setState({
        phase: "done",
        total: r.results.length,
        results: data.map((d) => ({ url: d.url, title: d.meta.title ?? d.url, kind: d.meta.kind?.trim() as Kind | undefined, where: d.meta.where?.trim(), excerpt: d.excerpt })),
      });
    }, 120);
    return () => { live = false; clearTimeout(t); };
  }, [q]);

  useEffect(() => {
    const close = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const results = state.phase === "done" ? state.results : [];
  const go = (url: string) => { setOpen(false); router.push(url); };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") { setOpen(false); return; }
    if (!results.length) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setActive((i) => (i + 1) % results.length); }
    if (e.key === "ArrowUp") { e.preventDefault(); setActive((i) => (i - 1 + results.length) % results.length); }
    if (e.key === "Enter") { e.preventDefault(); go(results[active].url); }
  };

  return (
    <div className="search" ref={box}>
      <label className="search-field" ref={field}>
        <SearchIcon size={14} />
        <input type="search" placeholder="Search topics and concepts" value={q} aria-label="Search the site"
               role="combobox" aria-expanded={open && !!q.trim()} aria-controls="search-results"
               aria-activedescendant={results.length ? `search-hit-${active}` : undefined}
               onFocus={() => { setOpen(true); void pagefind(); }} onChange={(e) => { setQ(e.target.value); setOpen(true); }}
               onKeyDown={onKey} />
      </label>
      <AnimatePresence>
        {open && q.trim() && (
          <motion.div id="search-results" className="search-results" style={place} variants={bead} {...presence}>
            {state.phase === "searching" && (
              <div className="search-state" aria-live="polite"><span className="search-spinner" aria-hidden /> Searching…</div>
            )}
            {state.phase === "unavailable" && (
              <div className="search-state" aria-live="polite">
                <SearchX size={18} aria-hidden />
                <div><strong>Search isn&apos;t available right now</strong><span className="dim small">The index couldn&apos;t be loaded. Try again in a moment.</span></div>
              </div>
            )}
            {state.phase === "done" && !results.length && (
              <div className="search-state" aria-live="polite">
                <SearchX size={18} aria-hidden />
                <div>
                  <strong>No matches for “{q.trim()}”</strong>
                  <span className="dim small">Try a shorter or more general term, such as a feature name: <em>clustering</em>, <em>roles</em>, <em>warehouse</em>.</span>
                </div>
              </div>
            )}
            {results.length > 0 && (
              <>
                <div className="search-head small" aria-live="polite">
                  {state.phase === "done" && state.total > SHOWN ? `Top ${SHOWN} of ${state.total} results` : `${results.length} result${results.length === 1 ? "" : "s"}`}
                </div>
                <ul role="listbox" className="search-list">
                  {results.map((r, i) => {
                    const Icon = (r.kind && KIND_ICON[r.kind]) || BookOpen;
                    return (
                      <li key={r.url} role="option" id={`search-hit-${i}`} aria-selected={i === active}>
                        <Link href={r.url} className={`search-hit ${i === active ? "on" : ""}`} onMouseEnter={() => setActive(i)} onClick={() => setOpen(false)}>
                          <span className="search-kind" aria-hidden><Icon size={14} /></span>
                          <span className="search-body">
                            <span className="search-title">
                              <strong>{r.title.replace(/ · Snowflake concepts, illustrated$/, "")}</strong>
                              {r.kind && <span className="search-tag">{r.kind}</span>}
                            </span>
                            {r.where && <span className="search-where">{r.where}</span>}
                            {/* Pagefind's excerpt is HTML with <mark> around matches, built from our own pages */}
                            <span className="search-excerpt" dangerouslySetInnerHTML={{ __html: r.excerpt }} />
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
                <div className="search-foot small" aria-hidden>
                  <span><kbd>↑</kbd><kbd>↓</kbd> to move</span>
                  <span><kbd><CornerDownLeft size={11} /></kbd> to open</span>
                  <span><kbd>esc</kbd> to close</span>
                </div>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
