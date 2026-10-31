import type { ReactNode } from "react";
import { rng, type Rng } from "./rng";

// A scene is data plus a script. It declares actors (where things sit and how
// they draw themselves from state), wires (how they connect) and beats (what
// happens, step by step). compile() runs the script once, from a seed, into a
// flat list of frames. The player only ever shows frames, so seeking to a
// beat and playing up to it always land on the same state.

export type Tone = "blue" | "green" | "yellow" | "red" | "mauve" | "peach" | "teal" | "sky" | "overlay";

/**
 * Something travelling along a wire during one frame. Data always travels
 * left to right; a `request` (a SELECT, a lookup, a statement) is the one
 * thing allowed to travel right to left, from a consumer back toward data.
 */
export type Packet = { id: string; from: string; to: string; label: string; tone?: Tone; ghost?: boolean; request?: boolean };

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

/**
 * Where an actor sits in the flow. Every scene reads left to right: sources
 * on the left, consumers on the right, what moves or holds data in between.
 * Asides (timelines, cost meters, notes) aren't in the flow; put them in a
 * band below it. compile() enforces this, so a scene that breaks it fails its
 * test and the build.
 */
export type Role = "source" | "flow" | "consumer" | "aside";

export type ActorSpec<S> = {
  role: Role;
  at: Rect;
  /** Hidden while this returns false (the default pipe appears on first use, say). */
  when?: (s: S) => boolean;
  view: (s: S) => ReactNode;
};

/** Drawn in the direction data moves: `from` is upstream, so it sits to the left of `to`. */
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
  send(from: string, to: string, label: string, opts?: { ms?: number; tone?: Tone; ghost?: boolean; request?: boolean; arrive?: (s: S) => void }): void;
  /** Several packets in the same frame, then every arrival in the next. */
  sendAll(packets: Omit<Packet, "id">[], opts?: { ms?: number; arrive?: (s: S) => void }): void;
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
  /** For scenes with no data flow at all (a cost meter over a timeline, say): no source or consumer to anchor. */
  layout?: "aside-only";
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

const cx = (r: Rect) => r[0] + r[2] / 2;
const fmt = (n: number) => Math.round(n * 10) / 10;

/**
 * The left-to-right rule, as errors: sources left of everything else in the
 * flow, consumers right of it, wires pointing downstream. Returns problems
 * rather than throwing, so tests can show them all at once.
 */
export function flowProblems<S extends Base>(spec: Pick<SceneSpec<S>, "id" | "actors" | "wires" | "layout">): string[] {
  const out: string[] = [];
  const actors = Object.entries(spec.actors);
  const inFlow = actors.filter(([, a]) => a.role !== "aside");
  const roles = new Set(inFlow.map(([, a]) => a.role));
  // At least one edge is anchored; a scene can start at a source, end at a consumer, or both
  const anchored = roles.has("source") || roles.has("consumer");
  if (spec.layout === "aside-only" && anchored) out.push(`${spec.id}: layout "aside-only" is for scenes with no source or consumer; this one has one, so drop it`);
  if (spec.layout !== "aside-only" && !anchored) out.push(`${spec.id}: nothing anchors either edge; give the data's origin role "source" or its user role "consumer" (or set layout: "aside-only" if no data moves)`);
  for (const [k, a] of inFlow) {
    for (const [o, b] of inFlow) {
      if (k === o) continue;
      if (a.role === "source" && b.role !== "source" && cx(a.at) >= cx(b.at))
        out.push(`${spec.id}: source "${k}" (x=${fmt(cx(a.at))}) must be left of ${b.role} "${o}" (x=${fmt(cx(b.at))})`);
      if (a.role === "consumer" && b.role !== "consumer" && cx(a.at) <= cx(b.at))
        out.push(`${spec.id}: consumer "${k}" (x=${fmt(cx(a.at))}) must be right of ${b.role} "${o}" (x=${fmt(cx(b.at))})`);
    }
  }
  for (const w of spec.wires ?? []) {
    const [a, b] = [spec.actors[w.from], spec.actors[w.to]];
    if (!a || !b || a.role === "aside" || b.role === "aside") continue;
    // A hand-off straight down a column (warehouse to its fallback) is fine; anything across must point right
    const sameColumn = a.at[0] < b.at[0] + b.at[2] && b.at[0] < a.at[0] + a.at[2];
    if (!sameColumn && cx(a.at) >= cx(b.at)) out.push(`${spec.id}: wire ${w.from} → ${w.to} points left; wires run downstream, so draw it ${w.to} → ${w.from}`);
  }
  return out;
}

/** Packets in a frame that break the rule: data moving left, or a "request" that isn't moving left. */
export function packetProblems<S extends Base>(spec: Pick<SceneSpec<S>, "id" | "actors">, packets: Packet[]): string[] {
  const out: string[] = [];
  for (const p of packets) {
    const [a, b] = [spec.actors[p.from], spec.actors[p.to]];
    if (!a || !b || a.role === "aside" || b.role === "aside") continue;
    const leftward = cx(a.at) > cx(b.at);
    if (leftward && !p.request) out.push(`${spec.id}: packet "${p.label}" ${p.from} → ${p.to} moves data right to left; move the actors, or mark it { request: true } if it's a request`);
    if (!leftward && p.request) out.push(`${spec.id}: request "${p.label}" ${p.from} → ${p.to} moves left to right; requests go from consumers back toward data`);
  }
  return out;
}

function checkFlow<S extends Base>(spec: SceneSpec<S>) {
  const problems = flowProblems(spec);
  if (problems.length) throw new Error(`Scene layout breaks the left-to-right rule:\n  ${problems.join("\n  ")}`);
}

export function defaultKnobs(spec: { knobs?: KnobSpec[] }): Knobs {
  return Object.fromEntries((spec.knobs ?? []).map((k) => [k.id, k.value]));
}

const OPENING_MS = 400;

export function compile<S extends Base>(spec: SceneSpec<S>, knobs: Knobs = defaultKnobs(spec)): Compiled<S> {
  checkFlow(spec);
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
      send: (from, to, label, opts = {}) => ctx.sendAll([{ from, to, label, tone: opts.tone, ghost: opts.ghost, request: opts.request }], opts),
      sendAll: (list, opts = {}) => {
        const packets = list.map((p) => ({ ...p, id: `${spec.id}-p${seq++}` }));
        const bad = packetProblems(spec, packets);
        if (bad.length) throw new Error(`Scene ${spec.id}, beat "${beat.id}":\n  ${bad.join("\n  ")}`);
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
