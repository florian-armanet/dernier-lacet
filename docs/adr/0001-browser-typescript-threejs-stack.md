# Browser game in TypeScript with Three.js, React only for menus

The game targets PC in the browser first (console release needs platform approval), so it is built with TypeScript, Three.js for the 3D race, React for menus and career screens, Vite for tooling, Vitest for tests, and IndexedDB for saves with file export.

## Consequences

- No game engine (Unity, Godot): physics, camera and asset pipeline are ours to write, which is acceptable for a stylised, drawn look with simple geometry.
- React stays out of the race view; the in-race HUD is plain DOM so the render loop has no framework overhead.
