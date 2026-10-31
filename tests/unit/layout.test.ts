import { describe, expect, it } from "vitest";
import { scenes } from "@/content/scenes";
import { flowProblems, packetProblems, type ActorSpec, type Base, type Role, type SceneSpec } from "@/lib/engine/scene";

// The left-to-right rule: sources on the left, consumers on the right, data
// moving downstream. Requests are the only thing allowed to travel back.

const a = (role: Role, x: number): ActorSpec<Base> => ({ role, at: [x, 0, 2, 2], view: () => null });
const scene = (actors: Record<string, ActorSpec<Base>>, wires: { from: string; to: string }[] = []) =>
  ({ id: "t", actors, wires }) as Pick<SceneSpec<Base>, "id" | "actors" | "wires" | "layout">;

describe("the rule", () => {
  it("accepts source → flow → consumer", () => {
    expect(flowProblems(scene({ src: a("source", 0), wh: a("flow", 5), app: a("consumer", 10) }, [{ from: "src", to: "wh" }, { from: "wh", to: "app" }]))).toEqual([]);
  });
  it("rejects a consumer on the left", () => {
    expect(flowProblems(scene({ app: a("consumer", 0), src: a("source", 5), wh: a("flow", 10) })).join()).toMatch(/consumer "app".*must be right of/);
  });
  it("rejects a wire drawn upstream", () => {
    expect(flowProblems(scene({ src: a("source", 0), app: a("consumer", 10) }, [{ from: "app", to: "src" }])).join()).toMatch(/points left/);
  });
  it("needs an anchor on at least one edge, unless no data moves", () => {
    expect(flowProblems(scene({ wh: a("flow", 0), tl: a("aside", 0) }))).toHaveLength(1);
    expect(flowProblems(scene({ wh: a("flow", 0), app: a("consumer", 10) }))).toEqual([]);
    expect(flowProblems({ ...scene({ wh: a("flow", 0), tl: a("aside", 0) }), layout: "aside-only" })).toEqual([]);
  });
  it("doesn't let aside-only hide a real anchor", () => {
    expect(flowProblems({ ...scene({ wh: a("flow", 0), app: a("consumer", 10) }), layout: "aside-only" }).join()).toMatch(/drop it/);
  });
  it("allows a hand-off straight down a column", () => {
    const down = { ...a("flow", 0), at: [0, 3, 2, 2] as [number, number, number, number] };
    expect(flowProblems(scene({ wh: a("flow", 0), fb: down, app: a("consumer", 10) }, [{ from: "wh", to: "fb" }]))).toEqual([]);
  });
  it("lets asides sit anywhere", () => {
    expect(flowProblems(scene({ tl: a("aside", 11), src: a("source", 0), app: a("consumer", 10) }))).toEqual([]);
  });
  it("lets requests, and only requests, travel right to left", () => {
    const s = scene({ src: a("source", 0), app: a("consumer", 10) });
    expect(packetProblems(s, [{ id: "1", from: "app", to: "src", label: "SELECT", request: true }])).toEqual([]);
    expect(packetProblems(s, [{ id: "1", from: "app", to: "src", label: "rows" }]).join()).toMatch(/right to left/);
    expect(packetProblems(s, [{ id: "1", from: "src", to: "app", label: "SELECT", request: true }]).join()).toMatch(/left to right/);
  });
});

describe("every scene reads left to right", () => {
  for (const [id, spec] of Object.entries(scenes)) {
    it(id, () => expect(flowProblems(spec)).toEqual([]));
  }
});
