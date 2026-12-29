import test from "node:test";
import assert from "node:assert/strict";
import { Game } from "../src/game.ts";
import { dist, p } from "../src/world.ts";
test("Story shows the gate before the lock and allows a silent retry", () => {
  const g = new Game(0, 1);
  assert.equal(g.guide[0], "Main gate");
  assert.equal(g.puzzleKey(g.sequence[0]), false);
  g.player = { ...g.vault };
  assert(g.puzzleKey(g.sequence[0]));
  assert(!g.puzzleKey(g.sequence[2]));
  assert.equal(g.step, 0);
  assert(!g.alarms);
  assert(!g.loot);
  for (const key of g.sequence) assert(g.puzzleKey(key));
  assert.equal(g.prompt, "Retrieve");
  g.interact();
  assert(g.loot);
  assert.equal(g.guide[0], "Escape");
});
test("Follow the Story trail from spawn to escape without sampling", () => {
  const g = new Game(0, 1, 1);
  g.crouch = true;
  const steps = new Set();
  for (let i = 0; i < 9000 && !g.finished; i++) {
    const [target, q] = g.waypoint;
    steps.add(target);
    if (g.prompt === "Inspect lock") {
      for (const n of g.sequence) assert(g.puzzleKey(n));
    }
    if (["Gate", "Door", "Retrieve", "Extract"].includes(g.prompt))
      g.interact();
    const next = g.trail()[1] || q,
      d = dist(g.player, next) || 1;
    g.tick(1 / 60, (next.x - g.player.x) / d, (next.z - g.player.z) / d);
  }
  assert.equal(
    g.finished,
    "Extracted",
    JSON.stringify([g.player, g.guide, g.finished, g.alerts, [...steps]]),
  );
  assert.equal(g.captures, 0);
});
