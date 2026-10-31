"use client";

import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { CategoryIcon } from "./CategoryIcon";

export type RailDomain = {
  slug: string; n: number; title: string; blurb: string;
  categories: { slug: string; title: string; icon: string; href: string; topics: number }[];
};

// Open or closed lives on <html data-rail>, set before paint by RAIL_BOOT, so
// the server markup never has to guess and CSS does all the moving. This hook
// reads it, and writes it back along with the reader's choice.
const KEY = "fp:rail";
const listeners = new Set<() => void>();
const read = () => document.documentElement.dataset.rail === "open";
function subscribe(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; }
function setOpen(open: boolean, remember = true) {
  document.documentElement.dataset.rail = open ? "open" : "closed";
  if (remember) localStorage.setItem(KEY, open ? "open" : "closed");
  listeners.forEach((fn) => fn());
}
/** On narrow screens the rail is an overlay, so it closes after a pick without changing the saved choice. */
const overlay = () => !matchMedia("(min-width: 1280px)").matches;
/** Topic pages need the width for the reading, so the rail starts closed there and toggling it isn't remembered. */
const isTopic = (path: string) => /^\/c\/[^/]+\/[^/]+\/?$/.test(path);
/** Where the rail should be on arriving at a page. Keep in step with RAIL_BOOT. */
function railDefault(path: string) {
  if (isTopic(path) || overlay()) return false;
  const saved = localStorage.getItem(KEY);
  return saved ? saved === "open" : true;
}

export function RailToggle() {
  const path = usePathname();
  const open = useSyncExternalStore(subscribe, read, () => false);
  const toggle = () => setOpen(!read(), !isTopic(path));
  return (
    <button className="ghost rail-toggle" onClick={toggle} aria-expanded={open} aria-controls="rail"
            aria-label={open ? "Hide site navigation" : "Show site navigation"} title="Site navigation ( [ )">
      {open ? <PanelLeftClose size={17} /> : <PanelLeftOpen size={17} />}
    </button>
  );
}

export function RailNav({ domains, conceptHome }: { domains: RailDomain[]; conceptHome: Record<string, string> }) {
  const path = usePathname();
  const seg = path.split("/").filter(Boolean);
  const here = seg[0] === "c" ? seg[1] : seg[0] === "concepts" ? conceptHome[seg[1]] : undefined;
  const hereDomain = domains.find((d) => d.categories.some((c) => c.slug === here))?.slug;

  // Arriving at a page (not the first load, which RAIL_BOOT handled) puts the rail where that page wants it
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (railDefault(path) !== read()) setOpen(railDefault(path), false);
  }, [path]);
  const pathRef = useRef(path);
  pathRef.current = path;
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && e.target.closest("input, textarea, [contenteditable]");
      if (e.key === "[" && !typing && !e.metaKey && !e.ctrlKey) setOpen(!read(), !isTopic(pathRef.current));
      if (e.key === "Escape" && overlay() && read()) setOpen(false, false);
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, []);

  return (
    <>
      <div className="rail-scrim" onClick={() => setOpen(false, false)} aria-hidden />
      <nav id="rail" className="rail" aria-label="Site">
        <Link href="/" className={`rail-home ${path === "/" ? "on" : ""}`}>All topics</Link>
        <ol className="rail-domains">
          {domains.map((d) => (
            <li key={d.slug} className={d.slug === hereDomain ? "here" : ""}>
              <div className="rail-domain">
                <span className="rail-n mono">{d.n}</span>
                <span className="rail-domain-text">
                  <strong>{d.title}</strong>
                  <span className="dim">{d.blurb}</span>
                </span>
              </div>
              <ul className="rail-cats">
                {d.categories.map((c) => (
                  <li key={c.slug}>
                    <Link href={c.href} className={c.slug === here ? "on" : ""} aria-current={c.slug === here ? "page" : undefined}>
                      <CategoryIcon name={c.icon} size={14} />
                      <span>{c.title}</span>
                      <span className="rail-count mono">{c.topics || "–"}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </nav>
    </>
  );
}
