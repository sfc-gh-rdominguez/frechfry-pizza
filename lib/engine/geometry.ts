import type { Rect } from "./scene";

// Where wires attach: the facing edges of two actors, so a line between a box
// on the left and one on the right runs edge to edge, not centre to centre.

export type Point = { x: number; y: number };

export function anchors(a: Rect, b: Rect): [Point, Point] {
  const [ax, ay, aw, ah] = a;
  const [bx, by, bw, bh] = b;
  const ac = { x: ax + aw / 2, y: ay + ah / 2 };
  const bc = { x: bx + bw / 2, y: by + bh / 2 };
  if (bx >= ax + aw) return [{ x: ax + aw, y: ac.y }, { x: bx, y: bc.y }];
  if (ax >= bx + bw) return [{ x: ax, y: ac.y }, { x: bx + bw, y: bc.y }];
  if (by >= ay + ah) return [{ x: ac.x, y: ay + ah }, { x: bc.x, y: by }];
  return [{ x: ac.x, y: ay }, { x: bc.x, y: by + bh }];
}

/** A gentle S-curve between two points; straight when they're level. */
export function path(p: Point, q: Point): string {
  const horizontal = Math.abs(q.x - p.x) >= Math.abs(q.y - p.y);
  if (horizontal) {
    const mx = (p.x + q.x) / 2;
    return `M ${p.x} ${p.y} C ${mx} ${p.y}, ${mx} ${q.y}, ${q.x} ${q.y}`;
  }
  const my = (p.y + q.y) / 2;
  return `M ${p.x} ${p.y} C ${p.x} ${my}, ${q.x} ${my}, ${q.x} ${q.y}`;
}

/** The same curve, sampled, so a packet can follow it. */
export function samples(p: Point, q: Point, n = 12): Point[] {
  const horizontal = Math.abs(q.x - p.x) >= Math.abs(q.y - p.y);
  const [c1, c2] = horizontal
    ? [{ x: (p.x + q.x) / 2, y: p.y }, { x: (p.x + q.x) / 2, y: q.y }]
    : [{ x: p.x, y: (p.y + q.y) / 2 }, { x: q.x, y: (p.y + q.y) / 2 }];
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, u = 1 - t;
    return {
      x: u * u * u * p.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * q.x,
      y: u * u * u * p.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * q.y,
    };
  });
}
