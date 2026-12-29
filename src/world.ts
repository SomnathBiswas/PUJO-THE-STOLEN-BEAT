export type Point = { x: number; z: number };
export const p = (x: number, z: number) => ({ x, z }),
  dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
export function rng(seed: number) {
  return () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}
export const titles = [
  "The Rajbari",
  "The Museum",
  "The Narrow Lanes",
  "The Blackout",
  "The Final Procession",
];
export type Block = Point & {
  w: number;
  d: number;
  kind: string;
  open: boolean;
};
export class World {
  blocks: Block[] = [];
  cells = new Map<number, Block[]>();
  level: number;
  constructor(level = 0) {
    this.level = level;
    const add = (x: number, z: number, w: number, d: number, kind = "wall") => {
      const b = { x, z, w, d, kind, open: false };
      this.blocks.push(b);
      for (let i = Math.floor(x - w / 2 - 1); i <= x + w / 2 + 1; i++)
        for (let j = Math.floor(z - d / 2 - 1); j <= z + d / 2 + 1; j++) {
          const key = i * 100 + j;
          if (!this.cells.has(key)) this.cells.set(key, []);
          this.cells.get(key)!.push(b);
        }
    };
    for (const s of [-1, 1]) {
      add(18 * s, 0, 3, 46, "house");
      add(8 * s, 21, 16, 1);
      add(8 * s, -22, 16, 1, "house");
      add(s * 7, 9, 10, 0.6);
      add(s * 15.5, 9, 3, 0.6);
      add(13 * s, 9, 2, 0.6, s < 0 ? "Glass" : "Vault");
      add(s * 8, -4, 13, 0.6);
      add(s * 15.5, -4, 2, 0.6, "Glass");
      add(9 * s, 14, 3, 2, "stall");
      add(s * 13, 18, 4, 1.8, s < 0 ? "taxi" : "cart");
      add(s * 10, -10, 2, 1, "desk");
      if (level === 0) {
        add(s * 6, 2, 3, 2, "hedge");
        add(s * 5, -10, 1, 7);
        add(s * 9, -14, 8, 1);
        add(s * 2, -14, 3, 1, "desk");
      }
      if (level === 1)
        for (let z = -15; z <= 5; z += 5) add(s * 6, z, 4, 2, "case");
      if (level === 2)
        for (let i = 0; i < 4; i++)
          add(s * (i % 2 ? 8 : 7), 4 - i * 5, 6, 2, "brick");
      if (level === 3)
        for (let i = 0; i < 5; i++)
          add(s * (i % 2 ? 6 : 9), 5 - i * 5, 4, 2, "crate");
      if (level === 4) {
        add(s * 8, 1, 1, 9, "pier");
        add(s * 5, -12, 4, 4, "crate");
      }
    }
    add(0, 9, 4, 0.6, "Gate");
    add(0, -4, 3, 0.6, "Door");
    add(0, -21, 34, 1);
    add(-5, 17, 4, 1.8, "taxi");
  }
  hit(a: Point, r = 0.36) {
    return this.cells
      .get(Math.floor(a.x) * 100 + Math.floor(a.z))
      ?.find(
        (b) =>
          !b.open &&
          Math.abs(a.x - b.x) < b.w / 2 + r &&
          Math.abs(a.z - b.z) < b.d / 2 + r,
      );
  }
  clear(a: Point, b: Point, r = 0.03) {
    const n = Math.ceil(dist(a, b) * 5);
    for (let i = 1; i <= n; i++)
      if (
        this.hit(p(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n), r)
      )
        return false;
    return true;
  }
  path(a: Point, b: Point, penalty?: (q: Point) => number) {
    const node = (x: number, z: number, g = 0) => ({
      x,
      z,
      g,
      f: g + Math.hypot(x - b.x, z - b.z),
    });
    const start = node(Math.round(a.x), Math.round(a.z)),
      key = (q: Point) => 100 * q.x + q.z;
    const frontier = [start],
      cost = new Map([[key(start), 0]]),
      prev = new Map<number, Point>();
    let best = start;
    while (frontier.length) {
      frontier.sort((a, b) => b.f - a.f);
      const q = frontier.pop()!;
      if (dist(q, b) < dist(best, b)) best = q;
      if (dist(q, b) < 0.72) break;
      for (const [dx, dz] of [
        [0, 1],
        [0, -1],
        [1, 0],
        [-1, 0],
      ]) {
        const v = node(
            q.x + dx,
            q.z + dz,
            q.g + 1 + (penalty?.(p(q.x + dx, q.z + dz)) ?? 0),
          ),
          k = key(v);
        if (
          Math.abs(v.x) > 16 ||
          Math.abs(v.z) > 20 ||
          this.hit(v) ||
          (penalty && Math.abs(height(v) - height(q)) > 1) ||
          v.g >= (cost.get(k) ?? Infinity)
        )
          continue;
        cost.set(k, v.g);
        prev.set(k, q);
        frontier.push(v);
      }
    }
    const result: Point[] = [];
    for (let q: Point | undefined = best; q; q = prev.get(key(q)))
      result.unshift(q);
    return result;
  }
}
export function height(a: Point) {
  if (a.x < 11.96 || a.x > 14.04) return 0;
  return Math.max(0, Math.min(2.6, (12.5 - a.z) * 0.85, (a.z + 2.8) * 0.85));
}
