import test from "node:test";
import assert from "node:assert/strict";
import { World, p, dist } from "../src/world.ts";
test("walls and paths", () => {
  for (let i = 0; i < 5; i++) {
    const w = new World(i);
    assert(!w.clear(p(0, 10), p(0, 8)));
    for (const b of w.blocks)
      if (["Gate", "Door"].includes(b.kind)) b.open = true;
    for (const x of [-9, 9]) {
      const route = w.path(p(0, 15), p(x, -18));
      assert(dist(route.at(-1), p(x, -18)) < 1);
      assert(route.every((q) => !w.hit(q)));
    }
  }
});
import { Echo, masking } from "../src/sound.ts";
test("conservation and overload", () => {
  const e = new Echo();
  e.capture("Dhak");
  e.capture("Cracker");
  assert(e.mix());
  assert.equal(e.load, 65);
  assert.equal(e.take(), "Thunder");
  assert.equal(e.load, 0);
  for (let i = 0; i < 4; i++) assert(e.capture("Dhak"));
  assert(!e.capture("Step"));
  assert(!e.capture("Dhak"));
  assert.equal(e.load, 0);
  assert.equal(e.disabled, 5);
  assert(masking(0.2) > masking(0.9));
});
import { Guard } from "../src/guard.ts";
test("guard occlusion, hearing and memory", () => {
  const w = new World(),
    g = new Guard("Patrol", [p(0, 7), p(0, 11)], 1);
  assert(!g.sees(w, p(0, 10)));
  assert.equal(g.hear(w, p(0, 10), 5, 0, "Step", 0), 0);
  assert(!g.hear(w, p(0, 10), 18, 0.93, "Dhak", 1));
  for (let i = 1; i <= 3; i++)
    assert.equal(g.hear(w, p(0, 10), 18, 0, "Dhak", i), i);
  assert.equal(g.state, "Search");
});
import { drumTrack } from "../src/sound.ts";
test("all four masking windows coincide with percussion accents", () => {
  const rate = 24000,
    track = drumTrack(rate);
  const energy = (t) =>
    track
      .slice(Math.floor(t * rate), Math.floor((t + 0.1) * rate))
      .reduce((sum, x) => sum + x * x, 0);
  assert(track.every((v) => Math.abs(v) <= 1));
  for (let b = 0; b < 8; b += 2) {
    assert(energy(b) > energy(b + 1) * 2);
    assert(energy(b + 1) > energy(b + 0.6) * 2);
    assert(masking(b + 0.1) > 0.9);
  }
});
test("escape percussion adds offbeat rolls and keeps the beat clock", () => {
  const regular = drumTrack(24000),
    escape = drumTrack(24000, true);
  assert.equal(escape.length, regular.length);
  assert(escape.every((x) => Math.abs(x) < 1));
  const energy = (arr, t) =>
    arr.slice(t * 24000, (t + 0.06) * 24000).reduce((a, x) => a + x * x, 0);
  for (let t = 0; t < 8; t += 2) {
    assert(energy(escape, t + 0.315) > energy(regular, t + 0.315) * 2);
    assert(energy(escape, t) > energy(escape, t + 0.315));
  }
});
