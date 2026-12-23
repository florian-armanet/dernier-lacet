import {
  FIXED_TIMESTEP,
  createPeloton,
  DEFAULT_STAGE_LENGTH,
  createRace,
  isRaceOver,
  setProfile,
  stepRace,
} from './engine';
import { TuningPanel } from './debug/tuning-panel';
import { loadTuning } from './debug/tuning';
import { Hud } from './hud/hud';
import { GamepadDevice } from './input/gamepad';
import { KeyboardDevice } from './input/keyboard';
import { PlayerControls } from './input/player-controls';
import { RaceView } from './render/race-view';

const PLAYER_ID = 'player';
/** Longest wall time one frame may simulate, s: avoids a burst of steps after a stall. */
const MAX_FRAME_SECONDS = 0.25;
/** Race time simulated once every rider has finished, s. */
const AFTER_RACE_SECONDS = 30;
/** Shortest stage the `length` URL parameter accepts, m: clears the starting grid. */
const MIN_STAGE_LENGTH = 100;

const canvas = document.querySelector<HTMLCanvasElement>('#scene')!;
const hudRoot = document.querySelector<HTMLDivElement>('#hud')!;

// Test settings from the URL, e.g. `?seed=3&length=1500`.
const query = new URLSearchParams(window.location.search);
const seed = Number(query.get('seed')) || 1;
const stageLength = Math.max(MIN_STAGE_LENGTH, Number(query.get('length')) || DEFAULT_STAGE_LENGTH);
const tuning = loadTuning();
const riders = createPeloton({ seed, playerId: PLAYER_ID, params: tuning.params });
const race = createRace({ seed, riders, stageLength, params: tuning.params });
setProfile(race, PLAYER_ID, tuning.profile);
const view = new RaceView(canvas, race, PLAYER_ID);
const controls = new PlayerControls(race, PLAYER_ID, new KeyboardDevice(), new GamepadDevice());
const hud = new Hud(hudRoot, race, PLAYER_ID);
const tuningPanel = new TuningPanel(document.body, race, PLAYER_ID, tuning);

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
  hud.update(controls);
  tuningPanel.update();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
