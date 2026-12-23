# Phase 1: prototype

Goal: prove that riding in the peloton is fun. The prototype answers three questions:

1. **Draft**: does the player feel sheltered, and see the energy saved?
2. **Energy**: do the two gauges force real choices (attack, eat, wait)?
3. **Sprint**: do launch timing and the chosen wheel decide the result?

## Scope

- One flat stage of 8 to 10 km (length configurable), finish line, final ranking.
- About 25 AI riders: hold pace, seek the draft, move around; 2 or 3 sprinters launch inside the last 300 m.
- Player controls: position left/right, effort level, brake, attack/sprint (held), follow wheel, aero position, gels 1 and 2. Keyboard (AZERTY) first, gamepad optional, mappings from `CONCEPTION.md`.
- HUD in French: speed, effort level, both gauges, draft indicator, distance to go, position.
- Simple 3D: flat road, simple-shape riders with toon shading, chase camera.
- Gameplay rules: ADR 0003.

Out of scope (later phases): teammates and team orders, breakaways, echelons and wind, relief, scenery, weather, career, React menus, saves, character editor, tutorial.

## Steps

Each step ends with `npm run check` and `npm run build` passing, then the user's go.

- [x] **1. Setup**: Vite, TypeScript, Three.js, Vitest, ESLint, Prettier, CI, `CLAUDE.md`, glossary, ADRs.
- [x] **2. Physics and energy**: power-to-speed model, draft, both gauges, gels, bonk, in `src/engine/`. Done when tests show: a rider in the draft drains less than one in the wind; emptying both gauges triggers the bonk; same seed and commands give the same result.
- [x] **3. Headless race**: AI peloton, finish line, ranking, `simulateRace()`. Done when a full race runs in a test without rendering and yields a complete ranking.
- [x] **4. 3D render**: road, riders, camera, driven by engine state. Done when `npm run dev` shows the race running.
- [x] **5. Controls**: keyboard, then gamepad, mapped to engine commands. Done when the player can ride the whole stage with either.
- [ ] **6. HUD**: gauges, draft indicator, speed, distance, position. Done when every value updates live during a race.
- [ ] **7. Feel tuning**: debug panel to adjust draft, drain and sprint parameters live, then playtests with the user. Done when the user judges the three questions above answered.
