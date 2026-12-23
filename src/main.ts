import {
  FIXED_TIMESTEP,
  createPeloton,
  DEFAULT_STAGE_LENGTH,
  createRace,
  isRaceOver,
  stepRace,
} from './engine';
import { GamepadDevice } from './input/gamepad';
import { KeyboardDevice } from './input/keyboard';
import { KEYBOARD_EFFORT_LEVELS, PlayerControls } from './input/player-controls';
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
const riders = createPeloton({ seed, playerId: PLAYER_ID });
const race = createRace({ seed, riders, stageLength });
const view = new RaceView(canvas, race, PLAYER_ID);
const controls = new PlayerControls(race, PLAYER_ID, new KeyboardDevice(), new GamepadDevice());

// Placeholder until the HUD (phase 1, step 6): effort level and key reminder.
function updateHud(): void {
  const level = Math.round(controls.effortLevel * KEYBOARD_EFFORT_LEVELS);
  const lock = controls.paceLocked ? ' (bloqué)' : '';
  hud.innerText =
    `Effort : ${level} / ${KEYBOARD_EFFORT_LEVELS}${lock}\n` +
    'Z/S effort · Q/D se placer · Maj freiner · Espace attaquer · E roue · A aéro · 1/2 gels';
}

let raceOverAt: number | null = null;
let accumulator = 0;
let last = performance.now();

function frame(now: number): void {
  const frameSeconds = Math.min((now - last) / 1000, MAX_FRAME_SECONDS);
  last = now;
  accumulator += frameSeconds;
  controls.update();
  while (accumulator >= FIXED_TIMESTEP) {
    accumulator -= FIXED_TIMESTEP;
    view.captureState();
    // Once stopped, the captured state equals the current one, so riders stand still.
    if (raceOverAt !== null && race.time - raceOverAt > AFTER_RACE_SECONDS) continue;
    stepRace(race);
    if (raceOverAt === null && isRaceOver(race)) raceOverAt = race.time;
  }
  view.render(accumulator / FIXED_TIMESTEP, frameSeconds);
  updateHud();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
