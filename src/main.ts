import {
  FIXED_TIMESTEP,
  createPeloton,
  DEFAULT_STAGE_LENGTH,
  createRace,
  isRaceOver,
  stepRace,
  type RiderSetup,
} from './engine';
import { RaceView } from './render/race-view';

const PLAYER_ID = 'player';
/** Longest wall time one frame may simulate, s: avoids a burst of steps after a stall. */
const MAX_FRAME_SECONDS = 0.25;
/** Race time simulated once every rider has finished, s. */
const AFTER_RACE_SECONDS = 30;
/** Shortest stage the `length` URL parameter accepts, m: clears the starting grid. */
const MIN_STAGE_LENGTH = 100;

const canvas = document.querySelector<HTMLCanvasElement>('#scene')!;
const hud = document.querySelector<HTMLDivElement>('#hud')!;

// Test settings from the URL, e.g. `?seed=3&length=1500`.
const query = new URLSearchParams(window.location.search);
const seed = Number(query.get('seed')) || 1;
const stageLength = Math.max(MIN_STAGE_LENGTH, Number(query.get('length')) || DEFAULT_STAGE_LENGTH);
// Until controls exist (phase 1, step 5) the AI rides the player's rider.
const riders = createPeloton({ seed, playerId: PLAYER_ID }).map((rider): RiderSetup =>
  rider.id === PLAYER_ID ? { ...rider, ai: {} } : rider,
);
const race = createRace({ seed, riders, stageLength });
const view = new RaceView(canvas, race, PLAYER_ID);

hud.textContent = 'Dernier Lacet — prototype';

let raceOverAt: number | null = null;
let accumulator = 0;
let last = performance.now();

function frame(now: number): void {
  const frameSeconds = Math.min((now - last) / 1000, MAX_FRAME_SECONDS);
  last = now;
  accumulator += frameSeconds;
  while (accumulator >= FIXED_TIMESTEP) {
    accumulator -= FIXED_TIMESTEP;
    view.captureState();
    // Once stopped, the captured state equals the current one, so riders stand still.
    if (raceOverAt !== null && race.time - raceOverAt > AFTER_RACE_SECONDS) continue;
    stepRace(race);
    if (raceOverAt === null && isRaceOver(race)) raceOverAt = race.time;
  }
  view.render(accumulator / FIXED_TIMESTEP, frameSeconds);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
