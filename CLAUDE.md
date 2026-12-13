# Dernier Lacet

Browser cycling career game. `CONCEPTION.md` is the design source of truth (French); read the sections relevant to the task before designing anything. Domain vocabulary lives in `GLOSSARY.md`; decisions in `docs/adr/`.

## Language

- Code, file names, comments, commit messages, ADRs: English.
- Every string shown to the player: French.
- Name domain concepts with the English term from `GLOSSARY.md`. A new domain term gets a glossary entry before it gets an identifier.

## Architecture

- `src/engine/` is the race engine: pure TypeScript, deterministic (fixed timestep, seeded RNG). It runs headless for simulated races and tests. Rendering, input and HUD read engine state; only commands flow back in. ESLint enforces the import boundary. See ADR 0002.
- Tests target the engine (Vitest, `tests/`). Gameplay rules from ADR 0003 get a test when implemented.

## Workflow

- The current phase's plan lives in `docs/plan/`: read it at the start of every session to know the next step, and tick a step once the user validates it.
- The project advances one **step** at a time; a step is a numbered item of the current plan agreed with the user. Finish the step, report, and wait for the user's go before starting the next one.
- "Phase" means one of the four development phases in `CONCEPTION.md` (phase 1 = prototype). "Stage" always means a race stage.
- A step is done when `npm run check` and `npm run build` pass.
- The user commits and pushes. Leave changes uncommitted unless asked.
- Record an ADR only for a decision that is hard to reverse, surprising without context, and the result of a real trade-off.
