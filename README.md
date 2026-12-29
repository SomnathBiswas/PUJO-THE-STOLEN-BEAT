# PUJO · The Stolen Beat

**Steal the sound of Kolkata’s festival, throw it past the guards, and recover a stolen artifact before the Dashami procession.**

An original single-player, isometric stealth game for the Astra 6.3 Game Builders Challenge. The fictional syndicate is the adversary. Festival visitors and performers are civilians.

## Opening comic and orientation

Choose **Play** or Story chapter 1 to see the theft of the Sun Disc. Tap the art to advance, use the arrow keys to move between panels, press Space to pause playback or Escape to skip to the briefing. Reduced motion starts in manual mode.

On phones and tablets, rotate to landscape. If the browser cannot lock the screen, turning upright pauses play. Turn sideways and tap Resume to continue.

## Run

Use Node 24 and npm. From the project root run these commands as needed.

```sh
npm install
npm run dev
npm test
npm run build
npm run preview
```

For a clean install use `npm ci` instead of `npm install`. Open the address printed by Vite in a WebGL 2 browser. Play needs no installation, microphone, account, or server beyond static hosting. Sound begins with the first input. Settings, best scores and achievements use this browser’s local storage.

With the development server running, run `npm run browser` in a second terminal. Set CHROME to the Chromium executable if it isn't /usr/bin/chromium. To test the production build instead, run `npm run preview -- --host 127.0.0.1` then `URL=http://127.0.0.1:4173 npm run browser`.

## First heist · Story

Choose Play and Start mission. Your goal is to get the Sun Disc out of the thief’s case and escape.

1. Follow the gold dots to the main gate and then the hall door. Move with WASD or the joystick. Open doors with E or the on-screen action. Use C to crouch and avoid the orange sight cones. The dots show a path, not guard-free passage.
2. Follow the dots to the case. Press E. Watch Bell, Drum and Knock light up and repeat the displayed order. Tap the buttons or use their number keys. Replay as needed. Guards and the clock pause during the puzzle. A wrong press lets you try again immediately.
3. When the case opens, press E to take the disc. Follow the green dots to the exit and press E to escape.

Story needs no samples or beat timing. Background drums are off by default. Enable them in Settings if desired. The whole puzzle works with sound muted.

## Advanced heist · Ghost, Time Trial and Daily

1. Choose Mission Select and one of the advanced modes. Preview the three sounds in the briefing, then start the mission. Move toward the drummer just above the starting point. Press E to sample Dhak. Sample Door to the left and Tram near the rails. The three cyan stations inside the mansion also supply these tones.
2. Cross through the gate, break the western window, or climb the raised eastern terrace. Press E beside the barrier. Aim between beats. Guards in earshot are marked in orange. Project sounds away from yourself to turn them. Replenish any tones used for distractions.
3. Cross on a loud beat. Stay out of orange cones. Break line of sight and change direction if spotted. The southern festival street is safe.
4. Each sample reveals its position in the lock sequence. Read it on the map or press E near the locked case to hear the sequence. Aim at the ground by the gold case and release each required sound in order. Approach and press E to take the contents. A wrong note resets the lock and triggers an alarm.
5. Reach the green extraction circle and press E. The white file, zero detections, zero overloads and a sub-four-minute completion are optional in the Rajbari.

| Input | Action |
| --- | --- |
| WASD, Shift, C | Move relative to camera, sprint, toggle crouch |
| E | Sample nearby station, open, break, vault, collect or extract |
| Space | Toggle self-noise absorption |
| Q, wheel, R | Select and preview sound, cycle, combine with compatible stored tone |
| Hold right mouse, click left | Aim at open ground within 15 m and release |
| Tab, T, Esc | Hold map, skip guide, pause |
| Touch | Drag left pad. Tap E, C, Sprint, Absorb, Mix or Aim then the ground. Tap inventory or map to expand. |

Adjust zoom, graphics, visual waves and audio in Settings. At 100 units, release a sound before absorbing more. Overflow empties ECHO, triggers an alarm and disables capture for five seconds. Entry delays investigation, Escape draws an immediate response, Parade and Thunder extend masking. Repeated lures at the same location lose effectiveness.

## Missions and scoring

Mission Select offers Story, Ghost (detection ends the run), Time Trial (240 seconds) and Daily (UTC day seed), with Easy, Normal and Hard. The two flashbacks trace the original theft. Collect the museum file, scan the moving courier in the lanes, restore the warehouse relay and time projections to the ferry window at the riverfront. All scenarios use acoustic locks and extraction.

Recovery and extraction award 1,000 points each. An unseen run awards 500, no overload awards 300, evidence awards 200 and each unique distracted guard awards 50. Time awards up to 500 minus two points per second. Detections cost 200 each, overloads 150 each and wrong sequences 100 each.

## Deployment

Build and serve the contents of dist over HTTPS. Vite uses relative paths for subdirectory hosting. netlify.toml supplies the build command and output directory. On another static host select Node 24, npm ci, npm run build and dist. No deployment was performed.

See DEVELOPMENT_STATUS.md for test scope and known limits, PROJECT_CONTEXT.md for architecture and ASSET_LICENSES.md for licensing.

## Gold beat challenge in advanced modes

Aim for the gold section of the timing strip. With absorption off, open a perimeter barrier and an inner barrier on the downbeat. Near the case, tap the three numbered tones or press 1, 2 and 3 on successive downbeats. The slots refer to the discovered order, which changes with the seed. You can also project manually from cover. Each of these five timed actions adds 75 points once, with a maximum of one bonus per beat. Earn all five in a successful run to unlock In Time. Collecting the objective adds a faster roll to the percussion without moving the timing window.

See SUBMISSION.md for the short pitch and demo route.
