// A latency budget: hops add seconds; the ceiling is the promise.

export type Hop = { label: string; seconds: number };
export type Budget = { ceiling: number; scale: number; hops: Hop[] };

export function budget(ceiling: number, scale = ceiling): Budget {
  return { ceiling, scale, hops: [] };
}

export function spend(b: Budget, label: string, seconds: number): void {
  b.hops.push({ label, seconds });
}

export function total(b: Budget): number {
  return b.hops.reduce((sum, h) => sum + h.seconds, 0);
}

export type Verdict = "ok" | "tight" | "over";

/** Under half the ceiling is comfortable; past it, the promise is broken. */
export function verdict(b: Budget): Verdict {
  const t = total(b);
  return t > b.ceiling ? "over" : t > b.ceiling / 2 ? "tight" : "ok";
}
