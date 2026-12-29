# Competition build assessment

The build has five chapters linked by story briefings, a bronze sun disc theft, two flashbacks and a riverfront interception. In advanced modes the player discovers a randomized order by sampling the three tones or inspecting the lock. Guards respond to projected sound, footsteps and alarms. Aim shows which guards can hear a projection, accounting for distance, timing, walls and listener sensitivity. Circuit overload plays back the stored noises and emits an alarm. New audio includes synthesized drum membrane strikes, double knocks, tram chimes, rain, alarms and spatial effects. The HUD, aiming feedback and animated level landmarks also support muted play.

## Guided Story

Story opens with four illustrated panels in English. Touch devices use landscape with a rotation prompt where native locking is unavailable. Browser emulation covers phone and tablet sizes. Physical iOS and Android checks remain outstanding.

The main Play route has a separate visual lock with replay and no penalty for mistakes. Gold dots lead to the case and green dots lead to the exit. The door, case lid and disc pickup animate. Background drums are opt-in. Effects are synthesized.

## Automated checks

- npm test passes 19 tests. The normal-difficulty advanced Rajbari test uses seed 1. Museum, Lanes, Blackout and Procession use seeds 8, 2, 8 and 8. All five run from the street through key sampling, west ingress, chapter-specific requirements, vault release, pickup and extraction with guards active. These are direct simulations, not complete browser playthroughs. Separate checks cover gate and elevated crossings.
- The guided Rajbari simulation follows the route from spawn to extraction without sampling. A separate muted Chromium test uses controlled positions at the case and exit to verify visual replay, a wrong press, unlocking, pickup and escape.
- Tests also cover 500 seed/layout placements, A* routes, collisions, vision and hearing, lure memory, conservation, masking, lock playback, loss and retry. The drum test checks peak headroom and the relative energy of strong, secondary and quiet beats in all four bars. Additional tests cover stage bonus limits, on-beat sound consumption and escape percussion.
- TypeScript and production Vite build pass. Vite reports one large JS chunk, approximately 619 kB before compression or 163 kB gzip.
- Browser tests target system Chromium with WebGL software rendering. The audio probe samples the final Web Audio signal. Signal presence and automated envelope tests cannot assess how the mix sounds on speakers.
- Production browser run passed without page or console errors. Verified settings persistence, briefing sound previews, live audio output, desktop movement, sample selection, projection, retry, return to menu, selection of all five chapter cards, the final briefing, and emulated touch movement, sampling, tap projection, crouch and absorption.

## Remaining competition checks

- Test playback on headphones and phone speakers, tune difficulty and timing with new players, and measure FPS and battery impact on physical devices. No physical-device or cross-browser performance claim is made.
- The five maps share an exterior street, perimeter and case mechanic, with different interior geometry and chapter objectives. The player can finish quickly with route knowledge. The automated seeds do not cover every strategy or difficulty.
- The title uses an illustrated backdrop with animated particles. Gameplay uses real-time 3D cutaways. Tall structures can obscure actors. Crowd movement is decorative, with timed masking. Guard memory is local and navigation under the terrace is planar. Classic Puja procession details are stylized.
- No public deployment or competition submission was made as part of this build.
