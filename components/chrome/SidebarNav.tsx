"use client";

import { Check, PanelLeft, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { Section } from "@/content/outlines";
import { GLIDE, SPRING } from "@/lib/motion/tokens";

export type NavTopic = { slug: string; n: number; title: string; href: string; minutes: number; sections: Section[] };

const READ = "fp:visited";
const pad = (n: number) => String(n).padStart(2, "0");

/** Which section of the page is being read: the last one whose top has passed a line 30% down the viewport. */
function useActiveSection(ids: string[]) {
  const [active, setActive] = useState<string | undefined>(ids[0]);
  useEffect(() => {
    if (!ids.length) return;
    const els = ids.map((id) => document.getElementById(id)).filter((e): e is HTMLElement => !!e);
    const pick = () => {
      const line = window.innerHeight * 0.3;
      let cur = els[0]?.id;
      for (const el of els) if (el.getBoundingClientRect().top <= line) cur = el.id;
      setActive(cur);
    };
    pick();
    window.addEventListener("scroll", pick, { passive: true });
    window.addEventListener("resize", pick);
    return () => { window.removeEventListener("scroll", pick); window.removeEventListener("resize", pick); };
  }, [ids]);
  return active;
}

/** Topics this browser has opened, so the path shows where the reader has been. */
function useVisited(current?: string) {
  const [seen, setSeen] = useState<Set<string>>(new Set());
  useEffect(() => {
    const prior: string[] = JSON.parse(localStorage.getItem(READ) ?? "[]");
    const next = new Set(prior);
    if (current) next.add(current);
    localStorage.setItem(READ, JSON.stringify([...next]));
    setSeen(new Set(prior));
  }, [current]);
  return seen;
}

export function SidebarNav({ title, href, items, current }: { title: string; href: string; items: NavTopic[]; current?: string }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [open]);

  const tree = (where: string) => <Tree where={where} title={title} href={href} items={items} current={current} onPick={() => setOpen(false)} />;
  const here = items.find((t) => t.slug === current);
  return (
    <>
      <aside className="sidebar" aria-label={`${title} contents`}>{tree("aside")}</aside>
      <button className="sidebar-toggle" onClick={() => setOpen(true)} aria-expanded={open}>
        <PanelLeft size={15} />
        <span>{here ? <><span className="dim mono">{pad(here.n)}/{pad(items.length)}</span> {here.title}</> : "Contents"}</span>
      </button>
      <AnimatePresence>
        {open && (
          <>
            <motion.div className="sheet-scrim" onClick={() => setOpen(false)}
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
            <motion.div className="sheet" role="dialog" aria-modal aria-label={`${title} contents`}
                        initial={{ x: "-104%" }} animate={{ x: 0, transition: GLIDE }} exit={{ x: "-104%", transition: { duration: 0.18 } }}>
              <button className="ghost sheet-close" onClick={() => setOpen(false)} aria-label="Close contents"><X size={16} /></button>
              {tree("sheet")}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

function Tree({ where, title, href, items, current, onPick }: { where: string; title: string; href: string; items: NavTopic[]; current?: string; onPick(): void }) {
  const here = items.find((t) => t.slug === current);
  const ids = here?.sections.map((s) => s.id) ?? [];
  const active = useActiveSection(ids);
  const seen = useVisited(current);
  const done = items.filter((t) => seen.has(t.slug) || t.slug === current).length;

  return (
    <nav className="tree">
      <Link href={href} className="tree-head" onClick={onPick}>
        <span className="kicker">Learning path</span>
        <strong>{title}</strong>
      </Link>
      <div className="tree-progress" aria-label={`${done} of ${items.length} topics opened`}>
        <span style={{ width: `${(done / items.length) * 100}%` }} />
      </div>
      <ol className="tree-list">
        {items.map((t) => {
          const isHere = t.slug === current;
          const wasSeen = seen.has(t.slug) && !isHere;
          return (
            <li key={t.slug} className={isHere ? "here" : wasSeen ? "seen" : ""}>
              <Link href={t.href} className="tree-topic" aria-current={isHere ? "page" : undefined} onClick={onPick}>
                <span className="tree-n mono">{wasSeen ? <Check size={12} /> : pad(t.n)}</span>
                <span className="tree-title">{t.title}</span>
              </Link>
              {isHere && t.sections.length > 0 && (
                <ol className="tree-sections">
                  {t.sections.map((s) => {
                    const on = s.id === active;
                    return (
                      <li key={s.id}>
                        <a href={`#${s.id}`} className={on ? "on" : ""} aria-current={on ? "location" : undefined} onClick={onPick}>
                          {/* Scoped to the topic: it glides between this topic's sections, but a new topic's marker
                              appears in place rather than flying in from wherever the last one was */}
                          {on && <motion.span layoutId={`tree-marker-${where}-${t.slug}`} className="tree-marker" transition={SPRING} />}
                          {s.title}
                        </a>
                      </li>
                    );
                  })}
                </ol>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
