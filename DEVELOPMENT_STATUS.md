# Development status

The playable build includes the Rajbari and four selectable variations, four modes, three difficulties, original synthesized audio, a beat clock, ECHO inventory, guard AI, a touch HUD, local progress and a static production bundle.

## Verified in the cloud checkout

- Node 24, clean npm ci, npm test (8 passed), TypeScript and Vite production build passed. Vite warns about the single roughly 592 kB JS bundle (154 kB gzip).
- A normal-difficulty seed 1 automated simulation walked the festival street, sampled all three tones, used the west windows, projected the generated sequence, retrieved the artifact and extracted with active guards. Gate and raised terrace tests independently crossed the perimeter.
- Tests checked 500 seeded placements across five scenarios, grid routes to both vault sites, sight obstruction, guard memory and hearing, storage conservation, mixing, masking, loss, retry, wrong tones and overload recovery. Placement checks do not establish a win for every seed.
- Playwright with system Chromium ran against both development and production servers. Verified title to gameplay, settings after reload, movement, capture, inventory, mouse release, retry, return to menu, touch crouch and absorption. No console or page errors in passing runs. The complete extraction check used game logic, not browser input.

## Known limits and next work

- Later missions vary obstacles and objective gates but share the street, mansion perimeter and extraction loop. They need full end-to-end playthroughs, additional environment differentiation and balance work. Sessions may be shorter than the five-to-ten-minute goal. Hard difficulty changes awareness rather than resources.
- The title uses an illustrated backdrop and animated particles. The gameplay scene is real-time 3D. Cutaway buildings have no roof fading. Some tall geometry can obscure actors. Weather, traffic, shadows and lighting are stylized. Full procession, searchlights, festival landmarks and reflective effects remain limited.
- Adaptive AI tracks repeated lures locally. It lacks long-term escape-route learning. Navigation is planar under the terrace. Crowds are decorative and timed crowd sounds mask noise. The sequence is explicitly shown instead of requiring a separate clue hunt. Overflow emits a single alarm rather than replaying each sound.
- Mobile testing used emulation. Joystick and touch projection, other browsers, actual audio quality, physical-device frame rates, accessibility and sustained play still need manual QA. No public deployment or fresh cloud snapshot test has been performed.
