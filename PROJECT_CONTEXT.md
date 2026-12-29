PUJO is an original browser stealth game. Run npm run dev. src/world.ts holds the shared metre grid, collision, sight rays and A* routing. Negative Z points toward the vault.
ECHO stores 100 units, with conserved mixes and five-second overload. Audio uses Web Audio synthesis.
Guards follow routes, remember projected sounds for 45 seconds and pursue visual contacts.
Game owns mission state. Interact with E, sample on source, Space toggles self absorption. Release within 2.4m of case, E to retrieve and E to extract.
View builds reusable meshes and batches static architecture. Coordinates project onto an orthographic camera rotated atan(10/27).
main.ts connects DOM menus, keyboard, mouse, touch, Web Audio time and LocalStorage. See README for controls. tests/browser.mjs uses Chromium through playwright-core. Mission variants share ECHO and extraction and add file, courier, relay and timing gates.
Eastern terrace uses world.height for stepping and visibility. Campaign scenario conditions live in Game.ready.

## Release handoff

Use Node 24 for native TypeScript stripping in the Node test runner. Vite builds with strict TypeScript. src/sound.ts owns costs, radii, combinations, preferences and Web Audio. src/guard.ts holds patrol, sensing, investigation, search and pursuit. src/world.ts holds world bounds and obstacles. src/game.ts runs deterministic state updates in substeps of up to 1/60 second. src/view.ts renders the scene. src/main.ts handles screens, input and frame scheduling. The menu clock pauses simulation. Local storage keys are pujoStats and pujoPrefs. For rules, controls and the exact verified scope, see README.md and DEVELOPMENT_STATUS.md.
