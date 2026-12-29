import { paving } from "./paving";
import * as T from "three";
import { Game } from "./game.ts";
import { p, rng, height, dist, type Point } from "./world.ts";
import { prefs, sounds } from "./sound.ts";
const dotGeometry = new T.CircleGeometry(1, 14);
const gem = new T.OctahedronGeometry(),
  rainMat = new T.PointsMaterial({
    color: 0xafdaff,
    size: 0.055,
    transparent: true,
    opacity: 0.58,
  });
const box = new T.BoxGeometry(),
  cyl = new T.CylinderGeometry(0.5, 0.5, 1, 12),
  orb = new T.SphereGeometry(0.5, 10, 7),
  ring = new T.RingGeometry(0.96, 1, 64);
const gold = 0xffb135,
  cyan = 0x46ffff,
  red = 0xff453f,
  blue = 0x152034,
  cream = 0xf8ca88;
const lit = new T.MeshStandardMaterial({ roughness: 0.63 }),
  bright = new T.MeshBasicMaterial();
const cache = new Map<number, T.Material>();
function part(
  parent: T.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  c: number,
  geo: T.BufferGeometry = box,
  glow = false,
) {
  const key = glow ? -c : c;
  if (!cache.has(key)) {
    const mat = glow ? bright.clone() : lit.clone();
    mat.color.setHex(c);
    cache.set(key, mat);
  }
  const m = new T.Mesh(geo, cache.get(key));
  m.position.set(x, y, z);
  m.scale.set(w, h, d);
  parent.add(m);
  m.castShadow = !glow;
  m.receiveShadow = true;
  return m;
}
function person(c: number, hero = false, guard = false) {
  const g = new T.Group();
  for (const s of [-1, 1]) {
    const leg = new T.Group();
    leg.position.set(s * 0.145, 0.76, 0);
    g.add(leg);
    part(leg, 0, -0.36, 0, 0.21, 0.7, 0.24, blue);
    if (hero || guard) part(leg, 0, -0.675, 0.05, 0.24, 0.15, 0.36, 0x191424);
  }
  part(g, 0, 1, 0, 0.59, 0.72, 0.36, c, cyl);
  part(g, 0, 1.52, 0, 0.39, 0.44, 0.39, 0xae6546, cyl);
  part(g, 0, 1.74, -0.03, 0.46, 0.19, 0.46, guard ? blue : 0x170f19, cyl);
  for (const s of [-1, 1]) {
    const arm = new T.Group();
    arm.position.set(s * 0.335, 1.29, 0);
    g.add(arm);
    part(arm, 0, -0.25, 0, 0.18, 0.56, 0.2, c, cyl);
    if (hero || guard)
      part(arm, 0, -0.57, 0.04, 0.14, 0.21, 0.16, 0xb5714a, cyl);
  }
  if (hero || guard) {
    part(g, 0, 1.33, 0, 0.61, 0.16, 0.43, red, cyl);
    part(g, -0.14, 1, -0.23, 0.17, 0.68, 0.08, red).rotation.z = -0.21;
    part(g, 0.08, 1.12, -0.23, 0.23, 0.23, 0.12, hero ? cyan : red, orb, true);
  }
  if (hero) {
    part(g, 0.03, 1, -0.19, 0.12, 0.8, 0.06, 0x865237).rotation.z = -0.57;
    part(g, 0.175, 0.79, -0.21, 0.34, 0.31, 0.15, 0x623322);
    part(g, 0, 1.77, 0.09, 0.46, 0.2, 0.34, 0x201827, orb).rotation.z = 0.22;
    part(g, 0.32, 1.14, 0.045, 0.22, 0.09, 0.23, cyan, cyl, true);
  }
  if (guard) part(g, 0, 1.63, 0.21, 0.45, 0.06, 0.09, red, box, true);
  return g;
}
function animate(g: T.Group, t: number, amount: number) {
  for (const i of [0, 1, 5, 6])
    g.children[i].rotation.x =
      Math.sin(t + (i % 2 ? Math.PI : 0)) * amount * (i > 1 ? 0.65 : 1);
}
export class View {
  renderer = new T.WebGLRenderer({
    canvas: document.querySelector("canvas")!,
    antialias: true,
    alpha: true,
  });
  camera = new T.OrthographicCamera();
  scene = new T.Scene();
  hero = person(blue, true);
  actors: T.Group[] = [];
  people: T.Group[] = [];
  sun = new T.DirectionalLight(0xffe0aa, 2.1);
  doorMeshes = new Map<Game["world"]["blocks"][number], T.Group>();
  rain = new T.BufferGeometry();
  rings: T.Mesh[] = [];
  cones: T.Mesh[] = [];
  track = new T.Vector3();
  taxi = new T.Group();
  beacon = new T.Group();
  lid = new T.Group();
  aim?: Point;
  focus = new T.Vector3();
  glows = new T.BufferGeometry();
  glowMat = new T.PointsMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    color: 0xff8c2e,
  });
  handoff = new T.Group();
  lockLights: T.Mesh[] = [];
  lamps: T.PointLight[] = [];
  adaptive = 1;
  slow = 0;
  shards: T.Mesh[] = [];
  drummers: T.Group[] = [];
  runner = person(0xff8321);
  init(g: Game) {
    for (const m of this.rings) (m.material as T.Material).dispose();
    this.scene.traverse((o) => {
      if (o instanceof T.InstancedMesh) o.dispose();
      if (o instanceof T.Mesh && o.userData.dynamic) {
        o.geometry.dispose();
        o.material.map?.dispose();
        o.material.dispose();
      }
    });
    this.scene = new T.Scene();
    this.rain.dispose();
    this.rain = new T.BufferGeometry();
    this.glows.dispose();
    this.glows = new T.BufferGeometry();
    if (!this.glowMat.map) {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 64;
      const context = canvas.getContext("2d")!,
        gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
      gradient.addColorStop(0, "#fff");
      gradient.addColorStop(0.22, "#ffffff55");
      gradient.addColorStop(1, "#ffffff00");
      context.fillStyle = gradient;
      context.fillRect(0, 0, 64, 64);
      this.glowMat.map = new T.CanvasTexture(canvas);
    }
    this.adaptive = 1;
    this.slow = 0;
    this.lockLights = [];
    this.lamps = [];
    this.shards = [];
    this.drummers = [];
    this.people = [];
    this.actors = [];
    this.cones = [];
    this.rings = [];
    this.doorMeshes.clear();
    this.aim = undefined;
    const scene = this.scene,
      random = rng(g.seed),
      staticGroup = new T.Group();
    scene.background = new T.Color(0x101735);
    scene.fog = new T.FogExp2(0x162149, 0.009);
    this.sun.position.set(-12, 26, 8);
    this.sun.castShadow = true;
    Object.assign(this.sun.shadow.camera, {
      left: -28,
      right: 28,
      top: 28,
      bottom: -28,
      far: 75,
    });
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.bias = -0.0004;
    scene.add(
      this.sun,
      new T.HemisphereLight(0xbdceff, 0x6a4374, 1.45),
      this.hero,
    );
    const make = (
      ...args: Parameters<typeof part> extends [unknown, ...infer U] ? U : never
    ) => part(staticGroup, ...args);
    const halos: number[] = [];
    const bulb = (x: number, y: number, z: number, c = gold, size = 0.14) => {
      halos.push(x, y, z);
      make(x, y, z, size, size, size, c, orb, true);
    };
    const lamp = (x: number, z: number) => {
      const l = new T.PointLight(0xff9b36, 32, 10, 1.7);
      l.position.set(x, 3, z);
      scene.add(l);
      this.lamps.push(l);
    };
    scene.add(paving(g.level));
    // Draped strings of marigolds across the festival gate.
    for (const z of [9, -4])
      for (const side of [-1, 1]) {
        const x = side * 2.18;
        for (let i = 0; i < 32; i++) {
          make(
            x,
            3.8 - i * 0.113,
            z + 0.44,
            0.18,
            0.17,
            0.18,
            i % 7 < 2 ? 0xbf263c : 0xff9418,
            orb,
          );
          const u = i / 31;
          make(
            x * (1 - u),
            3.67 - 0.62 * Math.sin(Math.PI * u),
            z + 0.55,
            0.122,
            0.13,
            0.13,
            i % 6 ? 0xffbc18 : 0xd53823,
            orb,
          );
        }
      }
    for (const s of [-1, 1])
      for (const x of [3, 5, 7, 9, 11]) {
        make(s * x, 2.5, 9.52, 0.075, 1.1, 0.08, blue);
        make(s * x, 2.28, 9.55, 0.35, 0.51, 0.35, 0xff7436, cyl, true);
        for (const y of [2.01, 2.56])
          make(s * x, y, 9.55, 0.39, 0.08, 0.39, 0x71372b, cyl);
        bulb(s * x, 2, 9.56);
      }
    for (const z of [16.4, 17.7]) make(0, 0.01, z, 34, 0.03, 0.09, 0xada7a5);
    for (let i = 0; i < 85; i++)
      make(
        random() * 32 - 16,
        0.008,
        random() * 12 + 7,
        0.06,
        0.008,
        random() * 0.8,
        0x9e7661,
      );
    for (const b of g.world.blocks) {
      const { x, z, w, d, kind: k } = b;
      if (["Glass", "Vault", "Gate", "Door"].includes(k)) {
        const group = new T.Group();
        group.position.y = height(b);
        this.doorMeshes.set(b, group);
        scene.add(group);
        part(
          group,
          x,
          1,
          z,
          w,
          2,
          d * 0.6,
          k === "Glass" ? 0x45bcd4 : k === "Vault" ? 0x9b5429 : 0x642531,
        );
        for (let j = 0; j < 5; j++)
          part(
            group,
            x - w / 2 + (w * (j + 0.5)) / 5,
            1,
            z + 0.21,
            0.044,
            2,
            0.05,
            cream,
          );
        part(
          group,
          x,
          1.4,
          z + 0.31,
          0.32,
          0.32,
          0.08,
          gold,
          box,
          true,
        ).rotation.z = 0.78;
        continue;
      }
      if (k === "house") {
        if (x !== 18 && x !== -18) continue;
        for (let i = -21; i < 22; i += 4) {
          const h = 5 + random() * 5;
          make(x, h / 2, i, 3, h, 3.99, random() > 0.5 ? 0xa0453b : 0x726583);
          for (let y = 2; y < h; y += 3) {
            make(x * 0.9, y, i, 0.4, 2, 1.45, 0x154847);
            for (let q = -2; q <= 2; q++)
              make(x * 0.885, y + q * 0.32, i, 0.1, 0.08, 1.55, 0x419c89);
            make(x * 0.91, y - 1, i, 1.4, 0.21, 4, cream);
          }
          make(x, h + 0.6, i, 1.5, 1.3, 1.5, blue, cyl);
        }
        continue;
      }
      if (k === "taxi") {
        this.car(staticGroup, x, z);
        continue;
      }
      if (k === "stall" || k === "cart") {
        make(x, 0.6, z, w, 1.2, d, 0x95482b);
        for (const s of [-1, 1])
          make(x + s * w * 0.45, 1.65, z, 0.09, 3, 0.09, cream);
        for (let j = 0; j < 10; j++) {
          make(
            x - w / 2 + (w * (j + 0.5)) / 10,
            2.8,
            z,
            w / 10,
            0.19,
            d + 0.4,
            j % 2 ? 0xd62344 : cream,
          ).rotation.x = 0.14;
          bulb(
            x - w / 2 + (w * (j + 0.5)) / 10,
            1.3,
            z + 0.55,
            j % 2 ? gold : 0xff5345,
            0.28,
          );
        }
        lamp(x, z + 1);
        continue;
      }
      const h = k === "hedge" ? 1.4 : k === "wall" || k === "brick" ? 2.3 : 1.3;
      make(
        x,
        h / 2,
        z,
        w,
        h,
        d,
        k === "hedge"
          ? 0x226157
          : k === "case"
            ? 0x338bad
            : k === "wall"
              ? 0x923739
              : 0x733b2a,
      );
      make(x, h, z, w + 0.08, 0.14, d + 0.1, k === "hedge" ? 0x529449 : cream);
      if (k === "wall" && w > 4) {
        for (let j = -w / 2 + 0.6; j < w / 2; j += 1.85) {
          make(x + j, 1.45, z + 0.35, 0.32, 2.9, 0.33, cream, cyl);
          make(x + j, 2.66, z + 0.35, 0.55, 0.24, 0.55, gold);
          bulb(x + j, 2.98, z + 0.35);
          make(x + j + 0.85, 1.32, z + 0.32, 1, 0.99, 0.06, 0x105451);
          for (let n = 0; n < 4; n++)
            make(
              x + j + 0.85,
              1 + n * 0.21,
              z + 0.36,
              1,
              0.045,
              0.05,
              0x35a5a1,
            );
        }
        make(x, 2.91, z, w + 0.2, 0.33, 1, 0xd17744);
      }
    }
    for (const z of [-4, 9]) {
      for (const s of [-1, 1]) {
        const x = s * (z === 9 ? 2.25 : 1.8);
        make(x, 2, z, 0.52, 4, 0.55, cream, cyl);
        for (let i = 0; i < 5; i++)
          make(
            x,
            3.55 + i * 0.25,
            z,
            1.36 - i * 0.2,
            0.28,
            1.36 - i * 0.2,
            i % 2 ? cream : 0xc53932,
          );
        bulb(x, 4.92, z, gold, 0.35);
      }
      for (let i = -12; i <= 12; i++) {
        const x = i * 0.18,
          y = 3.65 + Math.sqrt(5 - x * x) * 0.5;
        make(x, y, z, 0.21, 0.6, 0.8, 0x942935);
        bulb(x, y - 0.21, z + 0.45);
      }
      lamp(0, z + 0.8);
    }
    for (const z of [-15, -3, 8, 13, 20]) {
      for (let i = -64; i <= 64; i++) {
        const x = i / 4,
          y = 4.55 + 0.68 * Math.cos(x * 0.62);
        make(x, y, z, 0.28, 0.03, 0.03, 0x281f30).rotation.z =
          -0.4 * Math.sin(x * 0.62);
        if (i % 2 === 0) bulb(x, y - 0.1, z, i % 6 ? 0xffb32b : 0xfff1ba, 0.1);
        if (i % 16 === 4) {
          make(x, y - 0.5, z, 0.44, 0.65, 0.44, 0xff5534, cyl, true);
          bulb(x, y - 0.87, z);
        } else if (i % 4 === 1)
          make(
            x,
            y - 0.25,
            z,
            0.32,
            0.39,
            0.04,
            i % 3 ? 0xe12438 : gold,
          ).rotation.z = Math.PI / 4;
      }
    }
    for (const [n, x, z] of g.sources) {
      if (!g.guided) make(x, 0.18, z, 0.84, 0.36, 0.84, 0x19304b, cyl);
      if (!g.guided) make(x, 0.4, z, 0.76, 0.08, 0.76, cyan, cyl, true);
      if (n === "Dhak") {
        const man = person(0xff971e);
        man.position.set(x, 0.01, z - 0.6);
        scene.add(man);
        this.drummers.push(man);
        part(man, 0, 0.87, 0.53, 0.8, 0.98, 0.8, 0xcc3231, cyl).rotation.z =
          1.22;
      }
    }
    // Eastern terrace and stepped approaches
    for (let i = 0; i < 61; i++) {
      const z = 12.4 - i * 0.25,
        y = height(p(13, z));
      if (y > 0.04) {
        make(13, y - 0.09, z, 2, 0.18, 0.26, i % 4 ? 0x8c4541 : 0xb7764b);
        for (const x of [12, 14]) {
          make(x, y + 0.24, z, 0.08, 0.09, 0.26, cream);
          if (i % 6 === 0) {
            make(x, y / 2 + 0.16, z, 0.12, y + 0.36, 0.12, 0x7e4822);
            bulb(x, y + 0.42, z);
          }
        }
      }
    }
    // Inner courtyard pavilion and festival banners
    for (const s of [-1, 1]) {
      const x = s * 6;
      if (g.level === 0) {
        for (const j of [-1, 1])
          make(x + j, 2.1, 2, 0.15, 2.6, 0.15, cream, cyl);
        for (let i = 0; i < 8; i++)
          make(
            x,
            3.32 + i * 0.12,
            2,
            3.65 - i * 0.39,
            0.19,
            2.9 - i * 0.3,
            i % 2 ? 0xec9326 : 0xa12346,
          );
        bulb(x, 4.45, 2, gold, 0.29);
        lamp(x, 2);
      }
      for (let j = 0; j < 4; j++) {
        const z = -18 + j * 6;
        make(16 * s, 2, z, 0.15, 4, 0.15, 0x513426, cyl);
        make(16 * s, 4, z, 0.38, 0.58, 0.38, 0xffb854, cyl, true);
      }
    }
    if (g.level === 4) {
      for (let i = 0; i < 80; i++) {
        const x = random() * 32 - 16,
          z = -22 - random() * 10;
        make(x, 0.04, z, random() * 2, 0.03, 0.07, i % 4 ? 0x2f6a87 : gold);
      }
      make(0, -0.3, -27, 40, 0.4, 12, 0x114362);
      for (let i = 0; i < 3; i++) {
        make(-10 + i * 10, 0.3, -24, 7, 0.6, 2, 0x7b4631);
        make(-10 + i * 10, 1, -24, 3, 1.3, 1.8, 0xe1823a);
      }
    }
    for (const b of g.world.blocks) {
      if (b.kind === "case") {
        make(b.x, 2, b.z, 1, 1.5, 1, gold, orb);
        make(b.x, 2.8, b.z, 1.7, 0.2, 1.7, cream);
        for (const s of [-1, 1])
          make(b.x + s * 1.65, 2, b.z, 0.15, 2, 0.15, cream);
      }
      if (b.kind === "crate")
        for (const s of [-1, 1])
          make(b.x + s * 1.5, 0.85, b.z, 0.12, 1.7, 2.12, blue);
      if (b.kind === "brick")
        for (let j = -2; j <= 2; j++) {
          make(
            b.x + j,
            1.3,
            b.z + 1,
            0.72,
            1.2,
            0.1,
            j % 2 ? 0x155b4a : 0x113665,
          );
          bulb(b.x + j, 2.1, b.z + 1);
        }
    }
    // Extend the skyline beyond the playable blocks.
    make(0, -0.65, 0, 88, 0.6, 90, 0x111b31);
    const skyline = rng(39 + g.level);
    for (let i = -7; i <= 7; i++) {
      for (const side of [-1, 1]) {
        const x = i * 5,
          z = side * 27;
        if (g.level === 4 && side === -1) continue;
        const h = side > 0 ? 1 + skyline() * 2 : 4 + skyline() * 6;
        make(x, h / 2, z, 4.96, h, 6, i % 2 ? 0x222b48 : 0x352942);
        make(x, h, z, 5, 0.23, 6.1, 0x62516a);
        make(x, h + 0.25, z + 2.85, 5, 0.43, 0.27, 0x483851);
        if (i % 2) make(x - 1, h + 0.8, z, 1.9, 1.6, 1.9, blue, cyl);
        if (side < 0)
          for (let y = 1.4; y < h - 0.4; y += 2.4)
            for (const offset of [-1.3, 0, 1.3]) {
              const light = skyline() > 0.62;
              make(
                x + offset,
                y,
                z + 3.03,
                0.68,
                1.32,
                0.13,
                light ? 0xd79852 : 0x102539,
                box,
                light,
              );
              make(x + offset, y, z + 3.12, 0.06, 1.38, 0.08, 0x493239);
            }
        for (let j = 0; j < 8; j++)
          bulb(x - 2.2 + j * 0.62, h + 0.21, z - side * 2.91, 0xff9833, 0.09);
      }
    }
    const v = g.vault;
    make(v.x, 0.44, v.z, 1.6, 0.88, 1.6, blue);
    make(v.x, 0.92, v.z, 1.62, 0.08, 1.62, gold, box, true);
    this.beacon = new T.Group();
    if (g.level === 0) {
      part(this.beacon, 0, 0, 0, 1.04, 0.16, 1.04, 0xde7b28, cyl).rotation.x =
        Math.PI / 2;
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        part(
          this.beacon,
          0.45 * Math.sin(a),
          0.45 * Math.cos(a),
          0.11,
          0.11,
          0.36,
          0.07,
          gold,
          gem,
          true,
        ).rotation.z = -a;
      }
      part(this.beacon, 0, 0, 0.13, 0.54, 0.54, 0.15, gold, orb, true);
    } else {
      part(this.beacon, 0, 0, 0, 0.72, 0.91, 0.16, 0x973938);
      part(this.beacon, 0.05, 0, 0.01, 0.68, 0.84, 0.15, cream);
      part(this.beacon, 0, 0, 0.1, 0.7, 0.15, 0.05, gold, box, true);
    }
    for (let i = -1; i <= 1; i++)
      this.lockLights.push(
        part(
          scene,
          v.x + i * 0.46,
          0.5,
          v.z + 0.82,
          0.32,
          0.19,
          0.06,
          red,
          box,
          true,
        ),
      );
    this.glows.setAttribute("position", new T.Float32BufferAttribute(halos, 3));
    scene.add(new T.Points(this.glows, this.glowMat));
    if (g.level === 3) {
      make(-9, 0.68, 1, 1.1, 1.36, 0.62, blue);
      for (let i = -1; i <= 1; i++)
        make(-9 + i * 0.27, 0.94, 1.34, 0.14, 0.38, 0.1, gold, box, true);
    }
    if (g.level === 4) {
      this.handoff = new T.Group();
      part(this.handoff, 0, 0.6, 0, 7, 1.2, 2.5, 0x753523);
      part(this.handoff, 0, 1.8, 0, 4, 1.4, 2, cream);
      for (let i = -2; i <= 2; i++)
        part(
          this.handoff,
          i * 0.74,
          1.85,
          1.02,
          0.5,
          0.6,
          0.1,
          gold,
          box,
          true,
        );
      part(this.handoff, 0, 2.55, 0, 4.5, 0.25, 2.3, red);
      scene.add(this.handoff);
    }
    scene.add(this.beacon);
    this.lid = new T.Group();
    this.lid.position.set(g.vault.x, 0.96, g.vault.z - 0.79);
    for (const side of [-1, 1]) {
      part(this.lid, side * 0.76, 0.62, 0.8, 0.07, 1.24, 0.07, cream);
      part(this.lid, side * 0.76, 1.24, 0.8, 0.07, 0.08, 1.58, gold);
      part(this.lid, 0, 1.24, 0.8 + side * 0.76, 1.58, 0.08, 0.07, gold);
      part(this.lid, side * 0.76, 0.62, 1.56, 0.07, 1.24, 0.07, cream);
    }
    part(this.lid, 0, 0.3, 1.56, 0.42, 0.56, 0.1, blue);
    part(this.lid, 0, 0.36, 1.63, 0.12, 0.12, 0.06, gold, orb, true);
    scene.add(this.lid);
    this.taxi = new T.Group();
    this.car(this.taxi, 0, 0);
    scene.add(this.taxi);
    for (let i = 0; i < 24; i++) {
      const o = person([0xec3860, 0xff9811, 0x198d96, 0x9c47b7][i % 4]);
      o.position.set(random() * 32 - 16, 0, 11 + random() * 1.8);
      scene.add(o);
      this.people.push(o);
    }
    const batches = new Map<string, T.Mesh[]>();
    for (const o of staticGroup.children as T.Mesh[]) {
      const k = o.geometry.uuid + o.castShadow;
      if (!batches.has(k)) batches.set(k, []);
      batches.get(k)!.push(o);
    }
    for (const list of batches.values()) {
      const a = list[0],
        m = new T.InstancedMesh(
          a.geometry,
          a.castShadow ? lit : bright,
          list.length,
        );
      list.forEach((o, i) => {
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
        m.setColorAt(i, (o.material as T.MeshBasicMaterial).color);
      });
      m.castShadow = a.castShadow;
      m.receiveShadow = true;
      scene.add(m);
    }
    const drops = new Float32Array(900 * 3);
    for (let i = 0; i < drops.length; i++) drops[i] = (random() - 0.5) * 46;
    this.rain.setAttribute("position", new T.BufferAttribute(drops, 3));
    scene.add(new T.Points(this.rain, rainMat));
    if (g.level === 2) scene.add(this.runner);
    for (let i = 0; i < 19; i++)
      this.shards.push(part(scene, 0, 0, 0, 0.05, 0.13, 0.06, cyan, box, true));
    this.track.set(0, 0, 14.8);
    this.hero.rotation.y = Math.PI;
  }
  car(parent: T.Group, x: number, z: number) {
    part(parent, x, 0.69, z, 4, 0.78, 1.8, gold);
    part(parent, x, 1.29, z, 2.36, 0.66, 1.65, blue);
    part(parent, x, 1.65, z, 2.46, 0.16, 1.72, gold);
    for (const s of [-1, 1]) {
      part(
        parent,
        x + 2,
        0.77,
        z + s * 0.56,
        0.09,
        0.26,
        0.28,
        cream,
        box,
        true,
      );
      for (const j of [-1, 1])
        part(
          parent,
          x + 1.25 * s,
          0.4,
          z + j * 0.85,
          0.77,
          0.28,
          0.77,
          0x12121e,
          cyl,
        ).rotation.x = Math.PI / 2;
    }
  }
  project(a: Point, y = 0) {
    const v = new T.Vector3(a.x, y + height(a), a.z).project(this.camera);
    return p(((1 + v.x) * innerWidth) / 2, ((1 - v.y) * innerHeight) / 2);
  }
  ground(x: number, y: number) {
    const ray = new T.Raycaster();
    ray.setFromCamera(
      new T.Vector2((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight),
      this.camera,
    );
    const a = ray.ray.intersectPlane(
      new T.Plane(new T.Vector3(0, 1, 0), 0),
      new T.Vector3(),
    )!;
    return p(a.x, a.z);
  }
  draw(g: Game, dt: number) {
    const { camera: c, renderer: r, scene } = this,
      t = g.t,
      a = g.player;
    if (dt > 0.035) this.slow++;
    else this.slow = Math.max(-180, this.slow - 1);
    if (this.slow > 30) {
      this.adaptive = Math.max(0.62, this.adaptive - 0.12);
      this.slow = 0;
    }
    if (this.slow <= -180) {
      this.adaptive = Math.min(1, this.adaptive + 0.08);
      this.slow = 0;
    }
    const quality = prefs.quality,
      ratio =
        this.adaptive *
        Math.min(
          devicePixelRatio,
          quality === "High" ? 2 : quality === "Low" ? 0.65 : 1.25,
        );
    if (
      r.getPixelRatio() !== ratio ||
      r.domElement.width !== Math.floor(innerWidth * ratio) ||
      r.domElement.height !== Math.floor(innerHeight * ratio)
    ) {
      r.setPixelRatio(ratio);
      r.setSize(innerWidth, innerHeight);
    }
    r.shadowMap.enabled = quality !== "Low";
    this.sun.intensity = g.dark ? 0.36 : 1.74;
    const intro = matchMedia("(prefers-reduced-motion: reduce)").matches
      ? 0
      : Math.max(0, 1 - t / 1.85) ** 3;
    const h =
        (1 - 0.34 * intro) *
        (prefs.zoom / 2) *
        Math.max(1, (0.68 * innerHeight) / innerWidth),
      w = (h * innerWidth) / innerHeight;
    this.glowMat.size = (innerHeight * 0.52) / h;
    this.glowMat.opacity = g.dark ? 0.09 : 0.57 + 0.06 * Math.cos(t * 3);
    for (const lamp of this.lamps)
      lamp.intensity = g.dark ? 3 : 38 + 5 * Math.sin(3 * t + lamp.position.x);
    for (const [i, bulb] of this.lockLights.entries())
      bulb.material = cache.get(i < g.step ? -cyan : -red)!;
    if (g.level === 4)
      this.handoff.position.set(
        g.vault.x + Math.max(0, Math.sin((((t % 16) - 10) * Math.PI) / 6)) * 18,
        0.16 * Math.sin(t * 2),
        -22.3,
      );
    Object.assign(c, {
      left: -w,
      right: w,
      top: h,
      bottom: -h,
      near: 0.1,
      far: 110,
    });
    c.updateProjectionMatrix();
    this.track.lerp(
      this.focus.set(
        a.x * 0.87,
        0,
        Math.max(-16, Math.min(11.8 + 3 * intro, a.z)),
      ),
      1 - Math.exp(-dt * 7),
    );
    c.position.copy(this.track).add(new T.Vector3(10, 34 - 14 * intro, 27));
    c.lookAt(this.track);
    c.updateMatrixWorld();
    this.hero.position.set(
      a.x,
      height(a) +
        (g.acting > 0
          ? 0.25 * Math.sin((Math.PI * g.acting) / 0.3)
          : 0.027 *
            Math.abs(Math.sin(11 * t)) *
            Math.min(1, Math.hypot(g.velocity.x, g.velocity.z))),
      a.z,
    );
    this.hero.scale.y = (g.crouch ? 0.68 : 1) - Math.max(g.acting, 0) * 0.6;
    this.hero.rotation.y +=
      Math.atan2(
        Math.sin(g.angle - this.hero.rotation.y),
        Math.cos(g.angle - this.hero.rotation.y),
      ) *
      (1 - Math.exp(-dt * 21));
    this.hero.children[8].rotation.x =
      0.12 +
      Math.sin(9 * t) * 0.14 +
      Math.hypot(g.velocity.x, g.velocity.z) * 0.17;
    animate(
      this.hero,
      t * 11,
      Math.min(0.85, Math.hypot(g.velocity.x, g.velocity.z) * 0.16),
    );
    if (g.acting > 0)
      this.hero.children[6].rotation.x =
        -1.45 * Math.sin((Math.PI * g.acting) / 0.3);
    for (const [b, m] of this.doorMeshes) {
      if (!b.open) continue;
      m.userData.opened ??= t;
      const u = Math.min(1, (t - m.userData.opened) / 0.55);
      m.visible = u < 1 && b.kind !== "Glass";
      m.position.x = -(b.w + 0.2) * u * u * (3 - 2 * u);
    }
    const glass = g.shattered.at(-1);
    this.shards.forEach((m, i) => {
      const u = glass ? t - glass.t : 1;
      m.visible = u < 0.7;
      if (glass && m.visible) {
        m.position.set(
          glass.x + Math.sin(i * 42) * u * 2,
          Math.max(0.03, 1 + 2 * u - 6 * u * u),
          glass.z + Math.cos(i) * u * 2,
        );
        m.rotation.z = i + u * 7;
      }
    });
    if (g.level === 2) {
      this.runner.position.set(g.courier.x, 0, g.courier.z);
      this.runner.rotation.y = Math.cos(t * 0.38) > 0 ? 1.57 : -1.57;
      animate(this.runner, t * 9, 0.55);
    }
    for (const o of this.drummers) {
      o.children[5].rotation.x = -1.2 + Math.cos(t * Math.PI * 4) * 0.6;
      o.children[6].rotation.x = -1.2 - Math.cos(t * Math.PI * 4) * 0.6;
    }
    if (g.step === 3)
      this.lid.rotation.x = Math.max(-1.7, this.lid.rotation.x - dt * 3);
    const pickup = Math.min(1, (t - g.pickedAt) / 0.78);
    this.beacon.visible = !g.loot || pickup < 1;
    this.beacon.position.set(
      g.vault.x,
      1.66 + 0.18 * Math.sin(3 * t),
      g.vault.z,
    );
    this.beacon.rotation.set(-0.55, 0.38 + 0.65 * Math.sin(t), 0);
    if (g.loot) {
      this.beacon.position.lerp(this.hero.position, pickup);
      this.beacon.position.y += Math.sin(Math.PI * pickup) * 1.25 + pickup;
      this.beacon.scale.setScalar(1 - pickup * 0.9);
      this.beacon.rotation.y += pickup * 6;
    }
    this.people.forEach((o, i) => {
      const s = i % 2 ? 1 : -1;
      o.position.x += dt * s * 0.7;
      if (Math.abs(o.position.x) > 16) o.position.x = -16 * s;
      o.rotation.y = s * 1.57;
      animate(o, t * 6 + i, 0.32);
    });
    this.taxi.position.set(((t * 4) % 45) - 23, 0, 19.55);
    g.guards.forEach((guard, i) => {
      if (!this.actors[i]) {
        const actor = person(0x434664, false, true);
        if (guard.type === "Drone") {
          actor.clear();
          part(actor, 0, 0, 0, 1.2, 0.35, 0.8, blue);
          part(actor, 0, 0, 0.45, 0.34, 0.18, 0.13, red, box, true);
        }
        scene.add(actor);
        this.actors.push(actor);
        const cone = new T.Mesh(
          new T.BufferGeometry().setAttribute(
            "position",
            new T.BufferAttribute(new Float32Array(180), 3),
          ),
          new T.MeshBasicMaterial({
            transparent: true,
            opacity: 0.23,
            side: T.DoubleSide,
            depthWrite: false,
          }),
        );
        cone.userData.dynamic = true;
        scene.add(cone);
        this.cones.push(cone);
      }
      const o = this.actors[i];
      o.position.set(guard.x, guard.type === "Drone" ? 2.6 : 0, guard.z);
      o.rotation.y = guard.angle;
      if (guard.type !== "Drone") animate(o, t * 8, guard.wait > 0 ? 0 : 0.4);
      const cone = this.cones[i],
        coords: number[] = [];
      for (let j = 0; j <= 20; j++) {
        const angle = guard.angle - 0.644 + j * 0.0644;
        let b = p(guard.x, guard.z);
        for (let u = 0.2; u <= guard.range * (g.dark ? 0.55 : 1); u += 0.2) {
          b = p(guard.x + Math.sin(angle) * u, guard.z + Math.cos(angle) * u);
          if (g.world.hit(b, 0.03)) break;
        }
        if (j) coords.push(guard.x, 0.05, guard.z, ...coords.slice(-3));
        coords.push(b.x, 0.05, b.z);
      }
      const attr = cone.geometry.getAttribute("position");
      attr.array.set(coords.slice(3));
      attr.needsUpdate = true;
      cone.geometry.computeBoundingSphere();
      (cone.material as T.MeshBasicMaterial).color.setHex(
        guard.meter ? red : gold,
      );
    });
    this.rain.setDrawRange(0, quality === "Low" ? 240 : 500 + (g.seed % 400));
    scene.children.find(
      (o) => o instanceof T.Points && o.geometry === this.rain,
    )!.position.y = -((t * 8) % 12);
    let index = 0;
    const circle = (
      a: Point,
      r: number,
      color: number,
      opacity = 1,
      dot = false,
    ) => {
      if (!this.rings[index]) {
        const m = new T.Mesh(
          ring,
          new T.MeshBasicMaterial({
            transparent: true,
            side: T.DoubleSide,
            depthWrite: false,
          }),
        );
        m.rotation.x = -Math.PI / 2;
        scene.add(m);
        this.rings.push(m);
      }
      const m = this.rings[index++];
      m.geometry = dot ? dotGeometry : ring;
      m.visible = true;
      m.position.set(a.x, 0.09 + height(a), a.z);
      m.scale.setScalar(r);
      const mat = m.material as T.MeshBasicMaterial;
      mat.color.setHex(color);
      mat.opacity = opacity;
    };
    circle(a, 0.66, g.absorb ? 0xffda65 : cyan);
    const halo = this.rings[0];
    halo.renderOrder = 4;
    (halo.material as T.MeshBasicMaterial).depthTest = false;
    if (g.absorb) circle(a, 0.78 + 0.11 * Math.sin(t * 8), cyan, 0.6);
    if (!g.loot) circle(g.vault, 2.4, g.step === 3 ? cyan : gold, 0.47);
    if (!g.guided && g.tutorial === 3)
      circle(p(-5, 6), 0.7 + 0.21 * Math.sin(t * 5), gold);
    if (g.level === 3 && !g.scanned) circle(p(-9, 1), 1.7, gold);
    if (g.loot) circle(g.exit, 1.55, 0x54fd91);
    if (g.guided) {
      const points = g.trail();
      for (let j = 1; j < points.length; j++)
        circle(
          points[j],
          0.16 + 0.04 * Math.sin(t * 5 - j),
          g.loot ? 0x59ff99 : 0xffde77,
          1,
          true,
        );
    }
    const [goal, target] = g.waypoint;
    if (goal !== "Gate" && goal !== "Case")
      circle(
        target,
        0.76 + 0.16 * Math.sin(t * 4),
        g.loot ? 0x54fd91 : gold,
        0.87,
      );
    if (prefs.visual)
      for (const v of g.waves) circle(v, (t - v.t) * v.r, v.color, 1 - t + v.t);
    if (this.aim && g.echo.selected) {
      const target = this.aim;
      circle(
        target,
        0.45,
        dist(a, target) > 15 || g.world.hit(target, 0.05) ? red : cyan,
      );
      circle(target, sounds[g.echo.selected][1] * (1 - g.mask), cyan, 0.55);
      circle(a, 15, cream, 0.36);
    }
    for (; index < this.rings.length; index++)
      this.rings[index].visible = false;
    r.render(scene, c);
  }
}
