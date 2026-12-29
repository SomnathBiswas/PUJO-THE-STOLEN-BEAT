import { Game } from "../src/game.ts";
import { dist, p } from "../src/world.ts";
import test from "node:test";
import assert from "node:assert/strict";
function run(seed, level = 0) {
  const g = new Game(level, seed, 1, 3);
  function walk(x, z) {
    for (let i = 0; i < 1100; i++) {
      let dx = x - g.player.x,
        dz = z - g.player.z,
        d = Math.hypot(dx, dz);
      if (d < 0.18) {
        for (let j = 0; j < 24; j++) g.tick(1 / 60);
        return;
      }
      g.tick(1 / 60, dx / d, dz / d);
    }
    throw Error(
      JSON.stringify([g.player, x, z, g.finished, g.alerts, g.vault, g.exit]),
    );
  }
  walk(6, 15);
  walk(6, 18);
  g.interact();
  walk(6, 15);
  walk(-2, 13);
  g.interact();
  walk(-5, 12);
  g.interact();
  assert.equal(g.echo.load, 60);
  walk(-13, 12);
  walk(-13, 10);
  g.crouch = true;
  g.interact();
  walk(-13, 5);
  walk(-15.5, 5);
  if (level === 2 || level === 3) {
    walk(-15.5, 1.55);
    walk(level === 2 ? -11 : -9, 1.55);
    for (let i = 0; i < 1050 && !g.scanned && !g.finished; i++) {
      if (g.prompt) g.interact();
      g.tick(1 / 60);
    }
    assert(g.scanned);
    walk(-15.5, 1.55);
  }
  walk(-15.5, -3);
  g.interact();
  if (level === 1) {
    walk(-15.5, -7);
    g.interact();
    assert(g.docs);
  }
  walk(-15.5, -18);
  walk(g.vault.x, -18);
  if (level === 4) for (let i = 0; i < 400 && !g.ready; i++) g.tick(1 / 60);
  assert.equal(g.code, g.sequence.join(" → "));
  for (const n of g.sequence) {
    g.echo.index = g.echo.bag.indexOf(n);
    g.release(g.vault);
  }
  g.interact();
  assert(g.loot, g.finished);
  walk(-15.5, -18);
  walk(-15.5, 5);
  walk(-13, 5);
  walk(-13, 15);
  walk(g.exit.x, 15);
  g.interact();
  assert.equal(g.finished, "Extracted");
}
test("complete normal mission via side alley", () => run(1));
test("daily seeds keep sources and objectives open", () => {
  for (let l = 0; l < 5; l++)
    for (let i = 0; i < 100; i++) {
      const g = new Game(l, i * 7789);
      for (const q of [
        g.vault,
        g.paper,
        g.exit,
        ...g.sources.map(([, x, z]) => p(x, z)),
      ])
        assert(!g.world.hit(q), JSON.stringify([l, q]));
    }
});
test("time trial loss, ghost loss and fresh retry", () => {
  const trial = new Game(0, 9, 1, 2);
  trial.t = 239.99;
  trial.tick(0.02);
  assert.equal(trial.finished, "Time expired");
  const ghost = new Game(0, 9, 1, 1),
    guard = ghost.guards[0];
  ghost.player = p(guard.x + 0.1, guard.z);
  for (let i = 0; i < 150; i++) ghost.tick(0.016);
  assert(ghost.finished);
  assert.equal(ghost.alerts, 1);
  const fresh = new Game(0, 9, 1, 1);
  assert.deepEqual(ghost.sequence, fresh.sequence);
  assert(!fresh.finished);
});
test("wrong tone resets, overload alerts and cooldown expires", () => {
  const g = new Game(0, 3);
  g.player = { ...g.vault };
  g.capture(g.sequence[2]);
  g.release(g.vault);
  assert.equal(g.alarms, 1);
  assert.equal(g.step, 0);
  for (let i = 0; i < 5; i++) g.capture("Dhak");
  assert.equal(g.overloads, 1);
  assert(!g.echo.load);
  assert(!g.capture("Dhak"));
  g.player = p(0, 15);
  for (let i = 0; i < 320; i++) g.tick(0.016);
  assert(g.capture("Dhak"));
});
test("gate and elevated approaches cross the perimeter", () => {
  for (const x of [0, 13]) {
    const g = new Game(0, 33, 0);
    g.player = p(x, 13);
    g.absorb = true;
    for (let i = 0; i < 175; i++) {
      if (g.prompt === "Vault" || g.prompt === "Gate") g.interact();
      g.tick(1 / 60, 0, -1);
    }
    assert(g.entered);
    assert(g.player.z < 4);
    assert(!g.finished);
  }
});
for (const [level, seed, name] of [
  [1, 8, "museum file"],
  [2, 2, "courier interception"],
  [3, 8, "blackout relay"],
  [4, 8, "ferry window"],
]) {
  test("full normal extraction · " + name, () => run(seed, level));
}
test("inspection replays the permutation and reveals missing clues", () => {
  const g = new Game(0, 88),
    events = [];
  g.play = (name, a, m, f, delay) => events.push([name, delay]);
  assert.equal(g.code, "? → ? → ?");
  g.player = { ...g.vault };
  g.interact();
  assert.deepEqual(
    events,
    g.sequence.map((n, i) => [n, i * 0.75]),
  );
  assert.equal(g.code, g.sequence.join(" → "));
  assert.equal(g.echo.load, 0);
});

test("gold beat masks entry and scores only once per barrier group", () => {
  const game = new Game(0, 52, 1, 3);
  game.player = p(0, 10);
  game.tick(0.11);
  const baseline = game.score;
  game.interact();
  assert.equal(game.score - baseline, 75);
  assert.equal(game.perfect.size, 1);
  assert(!game.guards.some((o) => o.state === "Suspicious"));
  game.player = p(-13, 10);
  for (let i = 0; i < 120; i++) game.tick(1 / 60);
  game.interact();
  assert.equal(game.perfect.size, 1);
});
test("case rewards distinct beats and consumes every tone", () => {
  const game = new Game(0, 42, 1, 3);
  game.player = { ...game.vault };
  for (const tone of game.sequence) {
    game.capture(tone);
    game.release(game.vault);
    assert.equal(game.echo.load, 0);
    for (let i = 0; i < 120; i++) game.tick(1 / 60);
    game.tick(0.013);
  }
  assert.equal(game.perfect.size, 3);
  assert.equal(game.step, 3);
});
