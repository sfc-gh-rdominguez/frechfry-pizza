"use client";

import { useEffect, useRef, useState } from "react";
import { SceneView, useScene } from "./Companion";

// A scene on a loop, for the home page: every beat in order, holding on each
// caption long enough to read, then back to the start. It only runs while on
// screen. With reduced motion it stays on the last beat, where the point is.

const HOLD_MS = 2600;

export function HeroScene({ id }: { id: string }) {
  const { spec, compiled, reduced, tl } = useScene(id);
  const last = spec.beats.length - 1;
  const [beat, setBeat] = useState(reduced ? last : 0);
  const [visible, setVisible] = useState(false);
  const ref = useRef<HTMLElement>(null);
  const [, end] = compiled.ranges[beat];

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.3 });
    if (ref.current) io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  useEffect(() => { tl.goto(reduced ? last : beat); }, [beat, reduced]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (reduced || !visible || tl.index < end || tl.playing) return;
    const t = setTimeout(() => setBeat((b) => (b < last ? b + 1 : 0)), HOLD_MS);
    return () => clearTimeout(t);
  }, [reduced, visible, tl.index, tl.playing, end, last]);

  return (
    <figure ref={ref} className="scene hero-scene" aria-label={spec.title}>
      <SceneView spec={spec} compiled={compiled} tl={tl} reduced={reduced} />
      <div className="dots" aria-hidden>
        {spec.beats.map((b, i) => <span key={b.id} className={`dot ${i === tl.beat ? "on" : i < tl.beat ? "seen" : ""}`} />)}
      </div>
      <ol className="sr-only">{spec.beats.map((b) => <li key={b.id}>{b.caption}</li>)}</ol>
    </figure>
  );
}
