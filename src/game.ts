import { World, p, rng, height, dist, type Point } from "./world.ts";
import { Echo, sounds, masking } from "./sound.ts";
import { Guard } from "./guard.ts";
export const modes = ["Story", "Ghost", "Time Trial", "Daily"];
export const targets = [
  "Sun Disc",
  "Museum ledger",
  "Courier cipher",
  "Shipment manifest",
  "Escape plans",
];
export class Game {
  world: World;
  guards: Guard[] = [];
  player = p(0, 15);
  velocity = p(0, 0);
  angle = Math.PI;
  echo = new Echo();
  level: number;
  seed: number;
  difficulty: number;
  mode: number;
  vault: Point;
  exit: Point;
  paper: Point;
  sequence: string[];
  sources = [
    ["Dhak", -2, 13],
    ["Crowd", 4, 14],
    ["Tram", 6, 18],
    ["Cracker", -10, 12],
    ["Coin", 2, 12],
    ["Tram", -3, -7],
    ["Dhak", 0, -7],
    ["Door", 3, -7],
    ["Door", -5, 12],
  ] as [string, number, number][];
  t = 0;
  last = -1;
  mask = 0;
  boost = 0;
  stamina = 100;
  distance = 0;
  cool = 0;
  acting = 0;
  distractions = new Set<Guard>();
  step = 0;
  tutorial = 0;
  crouch = false;
  absorb = false;
  loot = false;
  entered = false;
  docs = false;
  scanned = false;
  finished = "";
  note = "";
  until = 0;
  captures = 0;
  releases = 0;
  alerts = 0;
  overloads = 0;
  alarms = 0;
  play = (name: string, a: Point, music = false, pitch = 1, delay = 0) => {};
  shattered: (Point & { t: number })[] = [];
  waves: (Point & { r: number; t: number; color: number })[] = [];
  constructor(level = 0, seed = Date.now(), difficulty = 1, mode = 0) {
    this.level = level;
    this.seed = seed;
    this.difficulty = difficulty;
    this.mode = mode;
    this.world = new World(level);
    const rand = rng(seed),
      side = () => (rand() < 0.5 ? -1 : 1);
    this.vault = p(side() * 9, -18);
    this.exit = p(side() * 12, 15);
    this.paper = p(side() * 15, -7);
    this.sequence = ["Tram", "Dhak", "Door"];
    for (let i = 2; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [this.sequence[i], this.sequence[j]] = [
        this.sequence[j],
        this.sequence[i],
      ];
    }
    const add = (type: string, x: number, z: number, u: number, v: number) => {
      const route = [p(x, z), p(u, v)];
      this.guards.push(
        new Guard(type, side() > 0 ? route : route.reverse(), difficulty),
      );
    };
    add("Patrol", -9, 7, -1, 7);
    add("Listener", 2, 7, 10, 7);
    add("Patrol", -3, -2, 3, -2);
    add("Patrol", -3, -12, 3, -12);
    if (level || difficulty === 2) add("Investigator", -13, -19, 13, -19);
    if (level >= 2) add("Drone", -14, 6, 14, 6);
    if (level >= 3) add("Elite", -12, -6, 12, -6);
    if (level) this.tutorial = 7;
  }
  get courier() {
    return p(11 * Math.sin(this.t * 0.38), 1.55);
  }
  get dark() {
    return (this.level === 3 && !this.scanned) || this.t % 24 > 22;
  }
  get surface() {
    const a = this.player;
    if (height(a) > 0.2) return "Metal";
    if (
      this.world.blocks.some(
        (b) => b.open && b.kind === "Glass" && dist(b, a) < 1.2,
      )
    )
      return "Glass";
    return a.z < -4
      ? "Wood"
      : a.z > 16
        ? "Metal"
        : Math.abs(a.x) > 11
          ? "Grass"
          : Math.abs(a.z - 4) < 1
            ? "Water"
            : "Stone";
  }
  known = new Set<string>();
  get code() {
    return this.sequence
      .map((n, i) => (i < this.step ? "✓" : this.known.has(n) ? n : "?"))
      .join(" → ");
  }
  get missing() {
    return this.sequence
      .slice(this.step)
      .filter((n) => !this.echo.bag.includes(n));
  }
  get guided() {
    return this.mode === 0;
  }
  get goalName() {
    return this.level === 0
      ? "Recover the stolen Sun Disc"
      : "Recover the " + targets[this.level].toLowerCase();
  }
  get guide(): [string, Point, string] {
    const a = this.player;
    if (this.loot) return ["Escape", this.exit, "Reach the green exit"];
    const entrance = (kind: string) =>
      this.world.blocks.find((b) => b.kind === kind)!;
    const gate = entrance("Gate"),
      door = entrance("Door");
    if (a.z > 9 && !gate.open)
      return ["Main gate", p(0, 10), "Open the main gate"];
    if (this.level === 2 && !this.scanned)
      return ["Courier", this.courier, "Scan the moving courier"];
    if (this.level === 3 && !this.scanned)
      return ["Power relay", p(-9, 1), "Switch on the power relay"];
    if (a.z > -4 && !door.open)
      return ["Hall door", p(0, -3), "Open the door across the courtyard"];
    if (this.level === 1 && !this.docs)
      return ["Witness file", this.paper, "Collect the witness file"];
    if (this.step === 3)
      return [
        targets[this.level],
        this.vault,
        "Take the " + targets[this.level],
      ];
    if (dist(a, this.vault) < 2)
      return [
        "Locked case",
        this.vault,
        this.ready
          ? "Solve the case puzzle"
          : "Wait for ferry · " + Math.ceil(16 - (this.t % 16)) + "s",
      ];
    return [
      "Locked case",
      this.vault,
      "Find the thief’s case in the " +
        (this.vault.x < 0 ? "west" : "east") +
        " room",
    ];
  }
  routeKey = "";
  route: Point[] = [];
  trail() {
    const [, target] = this.guide;
    const k = [this.player.x, this.player.z, target.x, target.z]
      .map(Math.round)
      .join("/");
    if (this.routeKey !== k) {
      this.routeKey = k;
      this.route = this.world.path(this.player, target, (v) =>
        this.level === 0 && v.z <= -8 && v.z >= -15 && Math.abs(v.x) < 6
          ? 5
          : 0,
      );
    }
    return this.route;
  }
  pickedAt = -10;
  puzzleKey(n: string) {
    if (
      !this.guided ||
      this.loot ||
      this.step === 3 ||
      !this.ready ||
      dist(this.player, this.vault) >= 2
    )
      return false;
    if (n !== this.sequence[this.step]) {
      this.step = 0;
      return false;
    }
    this.step++;
    if (this.step === 3) {
      this.wave(this.vault, 3, 0xffcd66);
      this.tell("Unlocked · take the " + targets[this.level]);
    }
    return true;
  }
  get waypoint(): [string, Point] {
    if (this.guided) {
      const [name, point] = this.guide;
      return [name, point];
    }
    if (this.loot) return ["Extract", this.exit];
    if (this.tutorial <= 1) return ["Dhaki", p(-2, 13)];
    if (this.tutorial === 3) return ["Lure", p(-5, 6)];
    if (!this.entered) return ["Gate", p(0, 9)];
    if (this.level === 1 && !this.docs) return ["File", this.paper];
    if (this.level === 2 && !this.scanned) return ["Courier", this.courier];
    if (this.level === 3 && !this.scanned) return ["Relay", p(-9, 1)];
    const missing = this.missing;
    const samples = this.sources
      .filter(([n, , z]) => missing.includes(n) && z < 0)
      .map(([n, x, z]) => [n, p(x, z)] as [string, Point]);
    return (
      samples.sort(
        (a, b) => dist(this.player, a[1]) - dist(this.player, b[1]),
      )[0] ?? ["Case", this.vault]
    );
  }
  get objective() {
    if (this.guided) return this.guide[2];
    if (this.loot) return "Extract at the green beacon";
    if (!this.entered) return "Enter the restricted grounds";
    if (this.level === 1 && !this.docs) return "Find the witness file";
    if (this.level === 2 && !this.scanned) return "Intercept the courier";
    if (this.level === 3 && !this.scanned) return "Restore power at the relay";
    if (!this.guided && this.missing.length)
      return "Sample " + this.missing.join(" · ");
    if (this.level === 4 && this.step < 3)
      return this.t % 16 > 10
        ? "Ferry in " + Math.ceil(16 - (this.t % 16)) + "s"
        : "Ferry open · " + Math.ceil(10 - (this.t % 16)) + "s";
    return this.step === 3
      ? "Collect " + targets[this.level]
      : "Unlock the " + (this.vault.x < 0 ? "west" : "east") + " case";
  }
  get ready() {
    return !(
      (this.level === 1 && !this.docs) ||
      (this.level === 2 && !this.scanned) ||
      (this.level === 3 && !this.scanned) ||
      (this.level === 4 && this.t % 16 > 10)
    );
  }
  get prompt() {
    const a = this.player;
    if (dist(a, this.exit) < 2 && this.loot) return "Extract";
    if (!this.docs && dist(a, this.paper) < 2) return "Collect file";
    if (!this.scanned && this.level === 2 && dist(a, this.courier) < 2)
      return "Scan courier";
    if (!this.scanned && this.level === 3 && dist(a, p(-9, 1)) < 2)
      return "Restore power";
    if (!this.loot && dist(a, this.vault) < 2)
      return this.step === 3 ? "Retrieve" : "Inspect lock";
    const b = this.nearBlock();
    if (b) return b.kind;
    return this.source ? "Sample " + this.source : "";
  }
  nearBlock() {
    return this.world.blocks.find(
      (b) =>
        !b.open &&
        ["Glass", "Gate", "Door", "Vault"].includes(b.kind) &&
        Math.abs(this.player.x - b.x) < b.w / 2 + 0.55 &&
        Math.abs(this.player.z - b.z) < 1.65,
    );
  }
  get source() {
    return this.sources
      .map(([n, x, z]) => ({ n, d: dist(this.player, p(x, z)) }))
      .sort((a, b) => a.d - b.d)
      .find((s) => s.d < 2.6)?.n;
  }
  tell(s: string) {
    this.note = s;
    this.until = this.t + 2;
  }
  wave(a: Point, r: number, color = 0x40faff) {
    this.waves.push({ ...a, r, t: this.t, color });
  }
  noise(n: string, a: Point, project = false, factor = 1) {
    this.play(n === "Door" && !project ? "Hinge" : n, a, false, factor);
    const radius = sounds[n][1] * factor;
    this.wave(a, radius, project ? 0x43ffff : 0xffb035);
    for (const g of this.guards) {
      const count = g.hear(
        this.world,
        a,
        radius,
        n === "Alarm" ? 0 : this.mask,
        project ? n : "",
        this.t,
      );
      if (count > 1) this.tell("Pattern recognized · change target");
      if (count === 1 && project) {
        this.distractions.add(g);
        if (n === "Entry") g.wait = 1.8;
        if (n === "Escape") g.go("Investigate", a);
      }
    }
  }
  capture(n: string) {
    if (this.echo.disabled > 0) return false;
    const overflow =
      this.echo.load + sounds[n][0] > 100 ? [...this.echo.bag] : [];
    if (!this.echo.capture(n)) {
      for (const [i, sample] of overflow.entries()) {
        this.play(sample, this.player, false, 1, i * 0.065);
        this.wave(this.player, sounds[sample][1], 0xff5353);
      }
      this.overloads++;
      this.absorb = false;
      this.noise("Alarm", this.player);
      this.tell("OVERLOAD · disabled 5s");
      return true;
    }
    this.captures++;
    this.play("Pulse", this.player);
    if (this.sequence.includes(n)) this.known.add(n);
    this.wave(this.player, 2);
    this.tell(
      this.known.has(n)
        ? "Key " + (1 + this.sequence.indexOf(n)) + "/3 · " + n
        : "Stored · " + n,
    );
    if (n === "Dhak") this.tutorial = Math.max(2, this.tutorial);
    return true;
  }
  action(n: string, factor = 1) {
    if (!this.absorb || !this.capture(n))
      this.noise(n, this.player, false, factor);
  }
  interact() {
    const s = this.prompt;
    if (!s || this.cool > 0 || this.finished) return;
    this.cool = 0.33;
    this.acting = 0.3;
    if (s === "Extract") {
      this.finished = "Extracted";
      this.play("Win", this.player);
    } else if (s === "Collect file") this.docs = true;
    else if (s === "Scan courier" || s === "Restore power") this.scanned = true;
    else if (s === "Retrieve") {
      if (this.guided && this.level === 0) {
        for (const barrier of this.world.blocks)
          if (
            ["Glass", "Vault"].includes(barrier.kind) &&
            (barrier.z < 0 || barrier.x * this.exit.x > 0)
          )
            barrier.open = true;
        this.routeKey = "";
      }
      this.loot = true;
      this.pickedAt = this.t;
      this.play("Pickup", this.player);
      this.guards.push(
        new Guard("Elite", [p(0, 6), p(0, -6)], this.difficulty),
      );
      this.tell(
        this.guided
          ? targets[this.level] + " recovered · follow the green trail"
          : "Reinforcements inbound",
      );
    } else if (s === "Inspect lock") {
      this.sequence.forEach((n, i) => {
        this.known.add(n);
        this.play(n, this.player, false, 1, i * 0.75);
      });
      this.cool = 2.2;
      this.tell("Listen · " + this.sequence.join(" → "));
    } else if (s.startsWith("Sample")) {
      if (this.capture(s.slice(7)) && !this.echo.disabled)
        this.play(s.slice(7), this.player, false, 1, 0.085);
    } else {
      const b = this.nearBlock()!;
      b.open = true;
      this.routeKey = "";
      if (this.onBeat && !this.absorb) {
        this.play(
          s === "Glass" ? "Glass" : s === "Vault" ? "Run" : "Hinge",
          this.player,
        );
        this.sync(b.z > 0 ? "perimeter" : "hall", b);
      } else
        this.action(s === "Glass" ? "Glass" : s === "Vault" ? "Run" : "Door");
      if (s === "Glass") {
        this.shattered.push({ ...b, t: this.t });
        if (this.mask > 0.7) this.tutorial = 6;
      }
    }
  }
  listeners(a: Point) {
    const n = this.echo.selected;
    if (!n || dist(a, this.player) > 15 || this.world.hit(a, 0.05)) return [];
    if (
      this.onBeat &&
      dist(a, this.vault) < 2.4 &&
      n === this.sequence[this.step]
    )
      return [];
    return this.guards.filter((o) =>
      o.canHear(this.world, a, sounds[n][1], n === "Alarm" ? 0 : this.mask),
    );
  }
  release(a: Point) {
    if (
      !this.echo.selected ||
      dist(a, this.player) > 15 ||
      this.world.hit(a, 0.05)
    ) {
      this.tell("Choose open ground within 15 m");
      return;
    }
    if (dist(a, this.vault) < 2.4 && !this.ready && !this.loot) {
      this.tell(this.objective);
      return;
    }
    const heard = this.listeners(a).length;
    const n = this.echo.take();
    this.releases++;
    const clean =
      this.onBeat &&
      !this.loot &&
      dist(a, this.vault) < 2.4 &&
      n === this.sequence[this.step];
    if (clean) {
      this.play(n, a);
      this.wave(a, 2.4);
    } else this.noise(n, a, true);
    if (n === "Thunder" || n === "Parade") this.boost = n === "Thunder" ? 5 : 2;
    if (this.tutorial < 4) this.tutorial = 4;
    this.tell(
      heard
        ? heard + " heard " + n + " · watch their cones"
        : "No guard heard it · lure between beats",
    );
    if (dist(a, this.vault) < 2.4 && !this.loot && this.step < 3) {
      if (!this.ready) {
        this.tell(this.objective);
        return;
      }
      if (n === this.sequence[this.step]) {
        this.known.add(n);
        this.step++;
        if (clean) {
          this.sync("lock" + this.step, a);
          return;
        }
        this.play("Accepted", this.player, false, 1, 0.19);
        this.tell(
          this.step === 3
            ? "Case unlocked · E"
            : "Tone accepted · " + this.step + "/3",
        );
      } else {
        this.step = 0;
        this.alarms++;
        this.noise("Alarm", this.vault);
        this.tell("Wrong tone · reset");
      }
    }
  }
  tick(dt: number, x = 0, z = 0, sprint = false) {
    if (this.finished) return;
    this.t += dt;
    this.cool -= dt;
    this.acting -= dt;
    this.boost -= dt;
    this.echo.disabled = Math.max(0, this.echo.disabled - dt);
    this.waves = this.waves.filter((w) => this.t - w.t < 1);
    const beat = Math.floor(this.t * 4);
    if (beat !== this.last) {
      this.last = beat;
      if (!this.guided && beat % 8 === 0)
        for (const [n, x, z] of this.sources)
          if (n === "Dhak") this.wave(p(x, z), 3, 0xffcd66);
      if (
        beat % 4 === 0 &&
        (this.echo.load >= 80 || this.guards.some((g) => g.meter > 0.4))
      )
        this.play("Danger", this.player);
      if (beat % 48 === 20) {
        if (!this.guided) this.play("Crowd", p(4, 14));
        this.boost = 1.6;
      }
      if (beat % 64 === 32 + (this.seed % 8)) {
        if (!this.guided) this.play("Cracker", p(0, 9));
        this.boost = 0.85;
        if (!this.guided) this.wave(p(0, 9), 12, 0xff8950);
      }
      if (!this.guided && beat % 60 === 10) this.play("Tram", p(6, 18));
    }
    this.mask = Math.max(masking(this.t), this.boost > 0 ? 0.85 : 0);
    const a = this.player,
      l = Math.hypot(x, z),
      run = sprint && l > 0 && this.stamina > 1 && !this.crouch;
    this.stamina = Math.min(
      100,
      Math.max(0, this.stamina + dt * (run ? -18 : 10)),
    );
    const speed = (run ? 6 : this.crouch ? 1.95 : 3.65) / Math.max(1, l);
    const before = { ...a };
    for (const k of ["x", "z"] as const) {
      this.velocity[k] +=
        ((k === "x" ? x : z) * speed - this.velocity[k]) * Math.min(1, dt * 14);
      const old = a[k];
      a[k] += this.velocity[k] * dt;
      if (
        this.world.hit(a) ||
        Math.abs(height(a) - height({ ...a, [k]: old })) > 0.22
      )
        a[k] = old;
    }
    if (l) this.angle = Math.atan2(x, z);
    this.distance += dist(a, before);
    if (this.distance > 1.5) {
      this.distance = 0;
      this.action(
        run ? "Run" : "Step",
        { Glass: 2, Metal: 1.4, Grass: 0.5, Stone: 1, Water: 1.2, Wood: 1.3 }[
          this.surface
        ] * (this.crouch ? 0.28 : 1),
      );
    }
    if (a.z < 8) this.entered = true;
    if (this.tutorial < 2) this.tutorial = this.source === "Dhak" ? 1 : 0;
    if (this.crouch && this.tutorial === 2) this.tutorial = 3;
    if (this.entered && this.tutorial <= 4) this.tutorial = 5;
    if (a.z < -4) this.tutorial = 7;
    for (const g of this.guards) {
      const cover =
        (height(a) > 1.2 ? 0.28 : 1) *
        (this.crouch ? 0.56 : 1) *
        (this.dark ? 0.55 : 1) *
        (this.loot ? 1.15 : 1);
      g.update(this.world, a, dt, a.z > 10.5 ? 0 : cover, () => {
        this.alerts++;
        this.play("Alarm", g);
        this.tell("Detected · break line of sight");
        if (this.mode === 1) this.finished = "Detected";
        for (const other of this.guards)
          if (other !== g && dist(g, other) < 10 && other.state !== "Chase")
            other.go("Investigate", a);
      });
      if (g.state === "Chase" && dist(g, a) < 1.05 && this.world.clear(g, a))
        this.finished = "Captured";
    }
    if (this.mode === 2 && this.t >= 240) this.finished = "Time expired";
  }
  perfect = new Set<string>();
  lastSync = -1;
  get onBeat() {
    return this.t % 2 < 0.32;
  }
  sync(key: string, where: Point) {
    if (this.guided) return;
    if (this.perfect.has(key) || this.lastSync === Math.floor(this.t / 2))
      return;
    this.lastSync = Math.floor(this.t / 2);
    this.perfect.add(key);
    this.wave(where, 4, 0xffce60);
    this.play("Accepted", where);
    this.tell("On beat · +75");
  }
  get score() {
    return (
      +this.loot * 1000 +
      +(this.finished === "Extracted") * 1000 +
      (this.alerts ? -200 * this.alerts : 500) +
      (this.overloads ? -150 * this.overloads : 300) +
      +this.docs * 200 +
      50 * this.distractions.size +
      75 * this.perfect.size +
      Math.max(0, 500 - Math.floor(this.t * 2)) -
      100 * this.alarms
    );
  }
}
