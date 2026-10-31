"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { beatOf, type Base, type Compiled } from "./scene";

// Plays a compiled scene. Frame k is shown for frames[k].ms, then the player
// moves to k + 1, until it reaches the frame it was asked to stop at. Going to
// a beat jumps to its first frame and plays to its last. With reduced motion,
// it jumps straight to the last.

export type Timeline = {
  index: number;
  beat: number;
  playing: boolean;
  speed: number;
  /** 0..1 through the whole scene, for the scrubber. */
  progress: number;
  goto(beat: number): void;
  play(): void;
  pause(): void;
  next(): void;
  prev(): void;
  replay(): void;
  seek(frame: number): void;
  setSpeed(speed: number): void;
};

export function useTimeline<S extends Base>(c: Compiled<S>, reduced: boolean): Timeline {
  const last = c.frames.length - 1;
  const [index, setIndex] = useState(0);
  const [stopAt, setStopAt] = useState<number | null>(null);
  const [speed, setSpeed] = useState(1);
  const playing = stopAt !== null && index < stopAt;

  // A recompile (a knob moved) keeps the reader on the same beat
  const beatRef = useRef(0);
  const prevC = useRef(c);
  useEffect(() => {
    if (prevC.current === c) return;
    prevC.current = c;
    const [, end] = c.ranges[Math.min(beatRef.current, c.ranges.length - 1)];
    setIndex(end);
    setStopAt(null);
  }, [c]);

  useEffect(() => {
    if (stopAt === null || index >= stopAt) return;
    const t = setTimeout(() => setIndex((i) => Math.min(i + 1, last)), c.frames[index].ms / speed);
    return () => clearTimeout(t);
  }, [index, stopAt, speed, c, last]);

  const beat = beatOf(c, index);
  beatRef.current = beat;

  const goto = useCallback((b: number) => {
    const n = Math.max(0, Math.min(b, c.ranges.length - 1));
    const [start, end] = c.ranges[n];
    if (reduced) { setIndex(end); setStopAt(null); return; }
    // Beat 0 starts from the opening frame, so the first thing that happens is seen happening
    setIndex(n === 0 ? 0 : start);
    setStopAt(end);
  }, [c, reduced]);

  const play = useCallback(() => {
    if (index >= last) { setIndex(0); setStopAt(last); return; }
    if (reduced) { setIndex(last); setStopAt(null); return; }
    setStopAt(last);
  }, [index, last, reduced]);

  const pause = useCallback(() => setStopAt(null), []);
  // Mid-beat, "next" finishes the beat; at its end, it plays the next one
  const next = useCallback(() => {
    const end = c.ranges[beat][1];
    if (index < end) { setIndex(end); setStopAt(null); } else goto(beat + 1);
  }, [goto, index, beat, c]);
  const prev = useCallback(() => goto(beat - 1), [goto, beat]);
  const replay = useCallback(() => goto(beat), [goto, beat]);
  const seek = useCallback((f: number) => { setStopAt(null); setIndex(Math.max(0, Math.min(f, last))); }, [last]);

  return { index, beat, playing, speed, progress: last ? index / last : 1, goto, play, pause, next, prev, replay, seek, setSpeed };
}
