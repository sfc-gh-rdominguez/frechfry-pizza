import type { ReactNode } from "react";
import { rng, type Rng } from "./rng";

// A scene is data plus a script. It declares actors (where things sit and how
// they draw themselves from state), wires (how they connect) and beats (what
// happens, step by step). compile() runs the script once, from a seed, into a
// flat list of frames. The player only ever shows frames, so seeking to a
// beat and playing up to it always land on the same state.

export type Tone = "blue" | "green" | "yellow" | "red" | "mauve" | "peach" | "teal" | "sky" | "overlay";

/** Something travelling along a wire during one frame. */
export type Packet = { id: string; from: string; to: string; label: string; tone?: Tone; ghost?: boolean };

/** What every scene's state carries, on top of its own domain fields. */
export type Base = {
  packets: Packet[];
  /** Actors to spotlight; when non-empty the rest dim. */
  focus: string[];
  /** Actors that just did something worth a nod or a shake. */
  nods: string[];
  shakes: string[];
};

/** Position and size on the scene grid, in grid units. */
export type Rect = [x: number, y: number, w: number, h: number];

export type ActorSpec<S> = {
  at: Rect;
  /** Hidden while this returns false (the default pipe appears on first use, say). */
  when?: (s: S) => boolean;
  view: (s: S) => ReactNode;
};

export type WireSpec<S> = {
  from: string;
  to: string;
  label?: string;
  dashed?: boolean;
  when?: (s: S) => boolean;
};

export type KnobSpec = {
  id: string;
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  format?: (v: number) => string;
};

export type Knobs = Record<string, number>;

export type BeatCtx<S> = {
  knobs: Knobs;
  rng: Rng;
  /** The state as of the last frame. Read it; change it only inside step(). */
  readonly s: S;
  /** Push one frame, shown for `ms`. Nods, shakes and packets last one frame. */
  step(ms: number, change?: (s: S) => void): void;
  /** One frame with a packet travelling a wire, then `arrive` applied in the next. */
  send(from: string, to: string, label: string, opts?: { ms?: number; tone?: Tone; ghost?: boolean; arrive?: (s: S) => void }): void;
  /** Several packets in the same frame, then every arrival in the next. */
  sendAll(packets: { from: string; to: string; label: string; tone?: Tone; ghost?: boolean }[], opts?: { ms?: number; arrive?: (s: S) => void }): void;
};

export type BeatSpec<S> = {
  id: string;
  /** Short label for the controls. */
  label: string;
  /** One sentence describing the beat's end state, read aloud and shown under the stage. */
  caption: string;
  run: (ctx: BeatCtx<S>) => void;
};

export type SceneSpec<S extends Base> = {
  id: string;
  title: string;
  seed: number;
  grid: { cols: number; rows: number };
  init: (knobs: Knobs, r: Rng) => Omit<S, keyof Base> & Partial<Base>;
  actors: Record<string, ActorSpec<S>>;
  wires?: WireSpec<S>[];
  knobs?: KnobSpec[];
  beats: BeatSpec<S>[];
};

export type Frame<S> = { state: S; ms: number; beat: number };

export type Compiled<S extends Base> = {
  spec: SceneSpec<S>;
  knobs: Knobs;
  frames: Frame<S>[];
  /** Inclusive [first, last] frame index of each beat. Frame 0 is the opening state. */
  ranges: [number, number][];
};

export function defineScene<S extends Base>(spec: SceneSpec<S>): SceneSpec<S> {
  const ids = new Set<string>();
  for (const b of spec.beats) {
    if (ids.has(b.id)) throw new Error(`Scene ${spec.id}: duplicate beat id "${b.id}"`);
    ids.add(b.id);
  }
  for (const w of spec.wires ?? []) {
    for (const end of [w.from, w.to]) {
      if (!spec.actors[end]) throw new Error(`Scene ${spec.id}: wire references unknown actor "${end}"`);
    }
  }
  return spec;
}

export function defaultKnobs(spec: { knobs?: KnobSpec[] }): Knobs {
  return Object.fromEntries((spec.knobs ?? []).map((k) => [k.id, k.value]));
}

const OPENING_MS = 400;

export function compile<S extends Base>(spec: SceneSpec<S>, knobs: Knobs = defaultKnobs(spec)): Compiled<S> {
  const r = rng(spec.seed);
  const initial = { packets: [], focus: [], nods: [], shakes: [], ...spec.init(knobs, r) } as unknown as S;
  const frames: Frame<S>[] = [{ state: initial, ms: OPENING_MS, beat: -1 }];
  const ranges: [number, number][] = [];
  let seq = 0;

  const last = () => frames[frames.length - 1].state;
  const push = (beat: number, ms: number, change?: (s: S) => void, packets: Packet[] = []) => {
    const s = structuredClone(last());
    // Momentary things belong to one frame only
    s.packets = packets;
    s.nods = [];
    s.shakes = [];
    change?.(s);
    frames.push({ state: s, ms, beat });
  };

  spec.beats.forEach((beat, i) => {
    const first = frames.length;
    const ctx: BeatCtx<S> = {
      knobs,
      rng: r,
      get s() { return last(); },
      step: (ms, change) => push(i, ms, change),
      send: (from, to, label, opts = {}) => ctx.sendAll([{ from, to, label, tone: opts.tone, ghost: opts.ghost }], opts),
      sendAll: (list, opts = {}) => {
        const packets = list.map((p) => ({ ...p, id: `${spec.id}-p${seq++}` }));
        push(i, opts.ms ?? 900, undefined, packets);
        push(i, 450, opts.arrive);
      },
    };
    beat.run(ctx);
    // A beat that only describes still gets a frame of its own
    if (frames.length === first) push(i, 600);
    ranges.push([first, frames.length - 1]);
  });

  return { spec, knobs, frames, ranges };
}

/** The beat a frame belongs to, treating the opening frame as part of beat 0. */
export function beatOf(c: { frames: { beat: number }[] }, frame: number): number {
  return Math.max(0, c.frames[frame]?.beat ?? 0);
}
