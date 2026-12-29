PUJO is an original browser stealth game. Run npm run dev. src/world.ts holds the shared metre grid, collision, sight rays and A* routing. Negative Z points toward the vault.
ECHO stores 100 units, with conserved mixes and five-second overload. Audio uses Web Audio synthesis.
Guards follow routes, remember projected sounds for 45 seconds and pursue visual contacts.
Game owns mission state. Interact with E, sample on source, Space toggles self absorption. Release within 2.4m of case, E to retrieve and E to extract.
View builds reusable meshes and batches static architecture. Coordinates project onto an orthographic camera rotated atan(10/27).
main.ts connects DOM menus, keyboard, mouse, touch, Web Audio time and LocalStorage. See README for controls. tests/browser.mjs uses Chromium through playwright-core. Mission variants share ECHO and extraction and add file, courier, relay and timing gates.
Eastern terrace uses world.height for stepping and visibility. Campaign scenario conditions live in Game.ready.

## Release handoff

Use Node 24 for native TypeScript stripping in the Node test runner. Vite builds with strict TypeScript. src/sound.ts owns costs, radii, combinations, preferences and Web Audio. src/guard.ts holds patrol, sensing, investigation, search and pursuit. src/world.ts holds world bounds and obstacles. src/game.ts runs deterministic state updates in substeps of up to 1/60 second. src/view.ts renders the scene. src/main.ts handles screens, input and frame scheduling. The menu clock pauses simulation. Local storage keys are pujoStats and pujoPrefs. For rules, controls and the exact verified scope, see README.md and DEVELOPMENT_STATUS.md.

## Competition build

src/story.ts holds the five briefings and mission outcomes. Sound discovery is stored in Game.known, independently from Echo.bag so projections consume inventory without erasing clues. Game.waypoint drives the compass and objective ring. Game.listeners and guard reactions use the same Guard.canHear attenuation. Lock inspection plays the three cues and reveals their order. The original eight-second percussion buffer loops on the audio clock, starting from mission time when resuming. The first 420 ms in each two-second cycle has strong masking. Audio previews never enter guard hearing. Game state advances separately from visual animation, with a frame delta cap and drum resync for large stalls. The mobile HUD uses pointer capture for movement and tap aiming.

## Presentation and timing

The gold scoring window spans the first 320 ms of each two-second drum cycle. Game.sync limits points by stage and cycle. The longer masking window still applies outside the scoring window. The escape percussion keeps the same phase and adds offbeat hits. src/paving.ts draws a seeded ground texture at scene initialization. The chapter artwork is a five-panel sheet with frames at 25 percent CSS background-position intervals. Reduced motion disables the opening camera move.

## Guided Story update

Game.guided applies to Story only. Game.guide returns a marker, its location and the immediate action. Game.trail caches grid routes. Story mode skips the sample inventory and opens src/lock.ts at the case. The simulation pauses while the visual puzzle runs. Game.puzzleKey validates each press. The optional background drum loop is disabled by default for all modes. Advanced modes keep the projection and timing systems. Run node tests/story-browser.mjs with the Vite dev server for the muted Story UI integration. It positions the player at the case and exit. tests/story.test.mjs separately walks the route from spawn.

The Chapter 1 Story opening runs in src/prologue.ts. The comic pauses its timer in hidden tabs and portrait touch viewports. src/orientation.ts manages landscape requests and the rotate prompt. Run node tests/intro.mjs against the production preview on port 4173.
