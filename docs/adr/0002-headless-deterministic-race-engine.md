# Headless, deterministic race engine separate from rendering

The race engine (`src/engine/`) is pure TypeScript with no dependency on Three.js or the DOM, advances in fixed timesteps and draws all randomness from a seeded RNG. One engine then serves played races, simulated races (run headless, as fast as possible) and time acceleration (several timesteps per frame), and it is testable without a browser. The same seed and the same command sequence always produce the same race.

## Consequences

- Renderer, HUD and input only read engine state and send commands; ESLint blocks engine imports from those layers.
- Engine code never calls `Math.random()` or reads wall-clock time.
