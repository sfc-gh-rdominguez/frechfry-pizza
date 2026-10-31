import { describe, expect, it } from "vitest";
import { scenes } from "@/content/scenes";
import { compile, defaultKnobs, defineScene, type Base } from "@/lib/engine/scene";
import { rng } from "@/lib/engine/rng";

describe("rng", () => {
  it("is deterministic per seed", () => {
    const a = rng(7), b = rng(7);
    expect(Array.from({ length: 5 }, () => a.next())).toEqual(Array.from({ length: 5 }, () => b.next()));
  });
});

describe("compile", () => {
  for (const [id, spec] of Object.entries(scenes)) {
    describe(id, () => {
      const s = spec as never as Parameters<typeof compile>[0];
      it("gives the same frames on every compile", () => {
        expect(JSON.stringify(compile(s).frames)).toBe(JSON.stringify(compile(s).frames));
      });
      it("covers every beat with contiguous frame ranges", () => {
        const c = compile(s);
        expect(c.ranges).toHaveLength(s.beats.length);
        c.ranges.forEach(([start, end], i) => {
          expect(start).toBeLessThanOrEqual(end);
          expect(start).toBe(i === 0 ? 1 : c.ranges[i - 1][1] + 1);
        });
        expect(c.ranges.at(-1)![1]).toBe(c.frames.length - 1);
      });
      it("only sends packets along declared actors", () => {
        for (const f of compile(s).frames) for (const p of f.state.packets) {
          expect(s.actors[p.from], p.from).toBeDefined();
          expect(s.actors[p.to], p.to).toBeDefined();
        }
      });
      it("draws every actor at every beat's end state", () => {
        const c = compile(s, defaultKnobs(s));
        for (const [, end] of c.ranges) {
          for (const a of Object.values(s.actors)) if (a.when?.(c.frames[end].state) ?? true) expect(() => a.view(c.frames[end].state)).not.toThrow();
        }
      });
    });
  }

  it("resets momentary state between frames", () => {
    const spec = defineScene<Base>({
      id: "t", title: "t", seed: 1, grid: { cols: 2, rows: 1 }, init: () => ({}),
      actors: { a: { role: "source", at: [0, 0, 1, 1], view: () => null }, b: { role: "consumer", at: [1, 0, 1, 1], view: () => null } },
      beats: [{ id: "x", label: "x", caption: "x", run: ({ step, send }) => { step(100, (s) => { s.nods = ["a"]; }); send("a", "b", "p"); } }],
    });
    const f = compile(spec).frames;
    expect(f[1].state.nods).toEqual(["a"]);
    expect(f[2].state.nods).toEqual([]);
    expect(f[2].state.packets).toHaveLength(1);
    expect(f[3].state.packets).toHaveLength(0);
  });

  it("rejects wires to unknown actors", () => {
    expect(() => defineScene<Base>({
      id: "t", title: "t", seed: 1, grid: { cols: 1, rows: 1 }, init: () => ({}),
      actors: { a: { role: "source", at: [0, 0, 1, 1], view: () => null } }, wires: [{ from: "a", to: "nope" }], beats: [],
    })).toThrow(/unknown actor/);
  });

  it("knobs change the story: more redeliveries, more duplicates", () => {
    const f = scenes.freshness as never as Parameters<typeof compile>[0];
    const dups = (rate: number) => compile(f, { dupRate: rate }).frames.at(-1)!.state as unknown as { table: { versions: { dup: boolean }[] } };
    expect(dups(0).table.versions.filter((v) => v.dup)).toHaveLength(0);
    expect(dups(0.6).table.versions.filter((v) => v.dup).length).toBeGreaterThan(0);
  });
});
