import { p, dist, type World, type Point } from "./world.ts";
export class Guard {
  x: number;
  z: number;
  angle = 0;
  state = "Patrol";
  meter = 0;
  wait = 0;
  timer = 0;
  repath = 0;
  index = 1;
  path: Point[] = [];
  target: Point;
  memory = new Map<string, number[]>();
  type: string;
  route: Point[];
  difficulty: number;
  constructor(type: string, route: Point[], difficulty: number) {
    this.type = type;
    this.route = route;
    this.difficulty = difficulty;
    this.x = route[0].x;
    this.z = route[0].z;
    this.target = route[1];
    this.face(this.target);
  }
  face(b: Point) {
    this.angle = Math.atan2(b.x - this.x, b.z - this.z);
  }
  get range() {
    return (
      (this.type === "Listener" ? 6 : this.type === "Drone" ? 11 : 8) *
      (0.85 + 0.15 * this.difficulty)
    );
  }
  sees(w: World, a: Point, visibility = 1) {
    const d = dist(this, a);
    return (
      d < this.range * visibility &&
      (d < 1.3 ||
        (a.x - this.x) * Math.sin(this.angle) +
          (a.z - this.z) * Math.cos(this.angle) >
          d * 0.8) &&
      w.clear(this, a)
    );
  }
  go(state: string, a: Point) {
    this.state = state;
    this.target = p(a.x, a.z);
    this.repath = 0;
    this.wait = 0;
  }
  canHear(w: World, a: Point, r: number, mask: number) {
    return (
      this.state !== "Chase" &&
      dist(a, this) <=
        r *
          (1 - mask) *
          (this.type === "Listener" ? 1.55 : 1) *
          (w.clear(this, a) ? 1 : 0.34)
    );
  }
  hear(w: World, a: Point, r: number, mask: number, name: string, t: number) {
    if (!this.canHear(w, a, r, mask)) return 0;
    const key = name + Math.round(a.x / 4) + "," + Math.round(a.z / 4);
    const m = this.memory.get(key),
      count = name && m && t - m[0] < 45 ? m[1] + 1 : 1;
    if (name) this.memory.set(key, [t, count]);
    if (count > 2) {
      this.go("Search", this);
      this.timer = 2;
      return count;
    }
    this.go("Suspicious", a);
    this.wait = count === 2 ? 1.2 : 0.32;
    if (count === 2 && this.type === "Investigator") this.target.x += 2;
    this.face(a);
    return count;
  }
  update(w: World, a: Point, dt: number, visible: number, alert: () => void) {
    const sees = visible > 0 && this.sees(w, a, visible);
    this.meter = Math.max(
      0,
      Math.min(
        1,
        this.meter +
          dt *
            (sees
              ? (0.52 + 0.35 * this.difficulty) *
                (this.type === "Elite" ? 1.6 : 1)
              : -0.41),
      ),
    );
    if (sees && this.meter >= 1 && this.state !== "Chase") {
      this.go("Chase", a);
      alert();
    }
    if (this.state === "Chase" && sees) {
      this.target = { ...a };
      this.face(a);
    } else if (sees) {
      this.face(a);
      return;
    }
    this.wait -= dt;
    this.repath -= dt;
    if (this.state === "Search") {
      this.angle += dt * 2;
      this.timer -= dt;
      if (this.timer <= 0) this.go("Return", this.route[this.index]);
      return;
    }
    if (this.wait > 0) return;
    if (this.state === "Idle") this.go("Patrol", this.route[this.index]);
    if (this.state === "Suspicious") this.go("Investigate", this.target);
    if (this.repath <= 0) {
      this.path = w.clear(this, this.target, 0.36)
        ? [this.target]
        : w.path(this, this.target);
      this.repath = 0.55;
    }
    while (this.path.length && dist(this, this.path[0]) < 0.12)
      this.path.shift();
    const next = this.path[0];
    if (!next || dist(this, this.target) < 0.18) {
      if (["Patrol", "Return"].includes(this.state)) {
        this.index = (this.index + 1) % this.route.length;
        this.state = "Idle";
        this.wait = 0.95;
      } else {
        this.state = "Search";
        this.timer = 3.2;
      }
      return;
    }
    this.face(next);
    const step = Math.min(
      dist(this, next),
      dt *
        (this.state === "Chase"
          ? 4.2
          : this.state === "Investigate"
            ? 2.9
            : 1.48),
    );
    const dest = p(
      this.x + Math.sin(this.angle) * step,
      this.z + Math.cos(this.angle) * step,
    );
    if (!w.hit(dest, 0.28)) {
      this.x = dest.x;
      this.z = dest.z;
    } else {
      this.go("Search", this);
      this.timer = 1;
    }
  }
}
