"use client";

import { useEffect, useState } from "react";
import { SceneView, useScene } from "@/components/companion/Companion";

// Plays every beat in order, holding on each caption long enough to read it,
// then marks the figure done. The capture script records between the marks.

const HOLD_MS = 2200;

export function Capture({ id }: { id: string }) {
  const { spec, compiled, reduced, tl } = useScene(id);
  const [beat, setBeat] = useState(-1);
  const [done, setDone] = useState(false);
  const last = spec.beats.length - 1;
  const [, end] = compiled.ranges[Math.max(beat, 0)];

  // Let the page settle on the opening frame, then start
  useEffect(() => { const t = setTimeout(() => setBeat(0), 900); return () => clearTimeout(t); }, []);
  useEffect(() => { if (beat >= 0) tl.goto(beat); }, [beat]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (beat < 0 || tl.index < end || tl.playing) return;
    const t = setTimeout(() => (beat < last ? setBeat(beat + 1) : setDone(true)), HOLD_MS);
    return () => clearTimeout(t);
  }, [beat, tl.index, tl.playing, end, last]);

  return (
    <div className="capture">
      <figure className="scene" data-started={beat >= 0 || undefined} data-done={done || undefined}>
        <div className="capture-title">{spec.title}</div>
        <SceneView spec={spec} compiled={compiled} tl={tl} reduced={reduced} corner="Simulation · illustrative timings" />
      </figure>
    </div>
  );
}
