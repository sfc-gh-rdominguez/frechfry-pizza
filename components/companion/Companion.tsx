"use client";

import { Download } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { scenes } from "@/content/scenes";
import { compile, defaultKnobs, type Base, type Compiled, type Knobs, type SceneSpec } from "@/lib/engine/scene";
import { useTimeline, type Timeline } from "@/lib/engine/timeline";
import { bead, ENTER, presence, swap } from "@/lib/motion/tokens";
import { Stage } from "./Stage";

// A companion pairs narrative with one scene. The prose sits on the left in
// <Beat> blocks; the scene sits sticky on the right. Scrolling a beat into
// the middle of the viewport plays it, and clicking a beat replays it.

type Ctx = { beat: number; ids: string[]; enter(i: number): void; replayAt(i: number): void };
const CompanionCtx = createContext<Ctx | null>(null);


export function useScene(id: string) {
  const spec = scenes[id] as SceneSpec<Base> | undefined;
  if (!spec) throw new Error(`Unknown scene "${id}"`);
  const [knobs, setKnobs] = useState<Knobs>(() => defaultKnobs(spec));
  const compiled = useMemo(() => compile(spec, knobs), [spec, knobs]);
  const reduced = useReducedMotion() ?? false;
  const tl = useTimeline(compiled, reduced);
  return { spec, knobs, setKnobs, compiled, reduced, tl };
}

/** The stage and its caption: what readers see, and what the capture script records. */
export function SceneView({ spec, compiled, tl, reduced, corner }: {
  spec: SceneSpec<Base>;
  compiled: Compiled<Base>;
  tl: Timeline;
  reduced: boolean;
  corner?: ReactNode;
}) {
  const frame = compiled.frames[tl.index];
  return (
    <>
      <div className="scene-tag dim small">{corner ?? "Simulation · illustrative timings"}</div>
      <Stage spec={spec} state={frame.state} ms={frame.ms} speed={tl.speed} reduced={reduced} />
      <div className="scene-caption" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          <motion.p key={tl.beat} variants={swap} {...presence}>
            <span className="mono dim">{tl.beat + 1}/{spec.beats.length}</span> {spec.beats[tl.beat].caption}
          </motion.p>
        </AnimatePresence>
      </div>
    </>
  );
}

export function Companion({ scene, n, title, children }: { scene: string; n: number; title: string; children: ReactNode }) {
  const { spec, knobs, setKnobs, compiled, reduced, tl } = useScene(scene);
  const ids = useMemo(() => spec.beats.map((b) => b.id), [spec]);

  // Scrolling into a beat plays it, once per entry. Refs keep `enter` stable,
  // so each Beat's observer is set up once.
  const goto = useRef(tl.goto);
  goto.current = tl.goto;
  const lastEntered = useRef(-1);
  const enter = useCallback((i: number) => {
    if (i === lastEntered.current) return;
    lastEntered.current = i;
    goto.current(i);
  }, []);
  const replayAt = useCallback((i: number) => { lastEntered.current = i; goto.current(i); }, []);

  return (
    <CompanionCtx.Provider value={{ beat: tl.beat, ids, enter, replayAt }}>
      <section className="companion" id={spec.id} aria-labelledby={`${spec.id}-title`}>
        {/* Each section arrives as it's scrolled to, heading first, then the scene */}
        <motion.header className="companion-head" initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }}
                       viewport={{ once: true, margin: "0px 0px -15% 0px" }} transition={ENTER}>
          <span className="companion-n mono">Part {n}</span>
          <h2 id={`${spec.id}-title`}>{title}</h2>
        </motion.header>
        <motion.div className="companion-grid" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "0px 0px -10% 0px" }} transition={{ ...ENTER, delay: 0.08 }}>
          <div className="companion-prose">{children}</div>
          <div className="companion-stage">
            <figure className="scene" aria-label={spec.title} data-playing={tl.playing || undefined}>
              <SceneView spec={spec} compiled={compiled} tl={tl} reduced={reduced} />
              <div className="scene-foot">
                <div className="dots" aria-hidden>
                  {ids.map((id, i) => <span key={id} className={`dot ${i === tl.beat ? "on" : i < tl.beat ? "seen" : ""}`} />)}
                </div>
                <DownloadMenu id={spec.id} title={spec.title} />
              </div>
              {spec.knobs && <KnobPanel spec={spec} knobs={knobs} onChange={setKnobs} />}
              {/* Every beat's end state as text, for screen readers and anyone who'd rather read */}
              <ol className="sr-only">{spec.beats.map((b) => <li key={b.id}>{b.caption}</li>)}</ol>
            </figure>
          </div>
        </motion.div>
      </section>
    </CompanionCtx.Provider>
  );
}

type Format = "gif" | "mp4";
const LABELS: Record<Format, string> = { gif: "Animated GIF", mp4: "MP4 video" };

// Downloads are rendered by the server the first time they're asked for
// (app/api/downloads), so the first click on a scene can take a while; after
// that it's cached. The menu fetches the file and saves it, showing progress.
function DownloadMenu({ id, title }: { id: string; title: string }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<Format | null>(null);
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", close); };
  }, [open]);

  const save = async (format: Format) => {
    setBusy(format);
    setFailed(false);
    try {
      const res = await fetch(`/api/downloads/${id}/?format=${format}`);
      if (!res.ok) throw new Error(String(res.status));
      const url = URL.createObjectURL(await res.blob());
      const a = Object.assign(document.createElement("a"), { href: url, download: `${id}.${format}` });
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch {
      setFailed(true);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="download" ref={ref}>
      <button className="ghost small" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu">
        <Download size={14} /> Download
      </button>
      <AnimatePresence>
        {open && (
          <motion.div className="download-menu" role="menu" variants={bead} {...presence}>
            {(["gif", "mp4"] as const).map((f) => (
              <button key={f} role="menuitem" disabled={busy !== null} onClick={() => save(f)} aria-busy={busy === f || undefined}>
                {LABELS[f]} <span className="dim">{busy === f ? "preparing…" : f.toUpperCase()}</span>
              </button>
            ))}
            <span className="dim small download-note" aria-live="polite">
              {busy ? "Rendering the animation; the first download of a scene can take about 20 seconds."
                : failed ? "That didn't work. Try again in a moment."
                : <>The full animation of “{title}”, every step in order.</>}
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function KnobPanel({ spec, knobs, onChange }: { spec: SceneSpec<Base>; knobs: Knobs; onChange: (k: Knobs) => void }) {
  return (
    <div className="knobs">
      {spec.knobs!.map((k) => (
        <label key={k.id} className="knob">
          <span className="small">{k.label}</span>
          <input type="range" min={k.min} max={k.max} step={k.step} value={knobs[k.id]}
                 onChange={(e) => onChange({ ...knobs, [k.id]: Number(e.target.value) })} />
          <span className="mono small">{k.format ? k.format(knobs[k.id]) : knobs[k.id]}</span>
        </label>
      ))}
    </div>
  );
}

export function Beat({ at, children }: { at: string; children: ReactNode }) {
  const ctx = useContext(CompanionCtx);
  if (!ctx) throw new Error("<Beat> must be inside a <Companion>");
  const i = ctx.ids.indexOf(at);
  if (i < 0) throw new Error(`<Beat at="${at}">: no such beat (have ${ctx.ids.join(", ")})`);
  const ref = useRef<HTMLDivElement>(null);
  const { enter } = ctx;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Active while it crosses a band just above the middle of the viewport
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) enter(i); }, { rootMargin: "-38% 0px -52% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [enter, i]);

  const state = i === ctx.beat ? "on" : i < ctx.beat ? "past" : "";
  return (
    <div ref={ref} className={`beat ${state}`} onClick={() => ctx.replayAt(i)}>
      {children}
    </div>
  );
}
