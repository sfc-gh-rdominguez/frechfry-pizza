"use client";

import { AnimatePresence, motion } from "motion/react";
import { anchors, path, samples } from "@/lib/engine/geometry";
import type { Base, SceneSpec } from "@/lib/engine/scene";
import { nod, pop, presence, shake, SPRING } from "@/lib/motion/tokens";

// Draws one frame of a scene: wires under, actors on the grid, packets on top.
// Every position is a percentage of the grid, so the scene scales with its
// container, and type scales with it via container query units in stage.css.

const pct = (n: number, of: number) => `${(n / of) * 100}%`;

export function Stage<S extends Base>({ spec, state, ms, speed, reduced }: {
  spec: SceneSpec<S>;
  state: S;
  /** How long this frame is shown, so packets take exactly that long to travel. */
  ms: number;
  speed: number;
  reduced: boolean;
}) {
  const { cols, rows } = spec.grid;
  const visible = (id: string) => spec.actors[id].when?.(state) ?? true;
  const busy = new Set(state.packets.flatMap((p) => [`${p.from}>${p.to}`, `${p.to}>${p.from}`]));
  const focused = state.focus.length > 0;

  return (
    <div className="stage" style={{ aspectRatio: `${cols} / ${rows}` }}>
      <svg className="wires" viewBox={`0 0 ${cols} ${rows}`} preserveAspectRatio="none" aria-hidden>
        <AnimatePresence>
          {(spec.wires ?? []).filter((w) => (w.when?.(state) ?? true) && visible(w.from) && visible(w.to)).map((w) => {
            const [p, q] = anchors(spec.actors[w.from].at, spec.actors[w.to].at);
            const on = busy.has(`${w.from}>${w.to}`);
            const dim = focused && !(state.focus.includes(w.from) && state.focus.includes(w.to));
            return (
              <motion.path key={`${w.from}>${w.to}`} d={path(p, q)} className={`wire ${on ? "on" : ""} ${w.dashed ? "dashed" : ""}`}
                           initial={{ opacity: 0 }} animate={{ opacity: dim ? 0.25 : 1 }} exit={{ opacity: 0 }}
                           transition={SPRING} vectorEffect="non-scaling-stroke" />
            );
          })}
        </AnimatePresence>
      </svg>

      <AnimatePresence>
        {Object.entries(spec.actors).filter(([id]) => visible(id)).map(([id, a]) => {
          const [x, y, w, h] = a.at;
          const dim = focused && !state.focus.includes(id);
          const motionNow = state.shakes.includes(id) ? shake : state.nods.includes(id) ? nod : undefined;
          return (
            <motion.div key={id} className={`slot ${focused && !dim ? "focused" : ""}`} data-actor={id}
                        style={{ left: pct(x, cols), top: pct(y, rows), width: pct(w, cols), height: pct(h, rows) }}
                        variants={pop} {...presence}>
              <motion.div className="slot-inner" animate={{ opacity: dim ? 0.32 : 1, filter: dim ? "saturate(0.4)" : "saturate(1)" }} transition={SPRING}>
                <motion.div className="slot-motion" animate={motionNow ?? { scale: 1, x: 0 }}>
                  {a.view(state)}
                </motion.div>
              </motion.div>
            </motion.div>
          );
        })}
      </AnimatePresence>

      {!reduced && state.packets.map((p) => {
        const from = spec.actors[p.from], to = spec.actors[p.to];
        if (!from || !to) return null;
        const pts = samples(...anchors(from.at, to.at));
        return (
          <motion.span key={p.id} className={`packet tone-${p.tone ?? "blue"} ${p.ghost ? "ghosted" : ""} ${p.request ? "request" : ""}`} aria-hidden
                       initial={{ left: pct(pts[0].x, cols), top: pct(pts[0].y, rows), scale: 0.4, opacity: 0 }}
                       animate={{ left: pts.map((pt) => pct(pt.x, cols)), top: pts.map((pt) => pct(pt.y, rows)), scale: [0.4, 1, 1, 1], opacity: [0, 1, 1, 0.9] }}
                       transition={{ duration: (ms * 0.92) / 1000 / speed, ease: "easeInOut" }}>
            {p.label}
          </motion.span>
        );
      })}
    </div>
  );
}
