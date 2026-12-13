// Builds the prototype's starting peloton: AI riders with varied profiles, a
// few sprinters, and optionally the player's rider, on a rolling-start grid.
import { DEFAULT_PARAMS, type EngineParams } from './params';
import type { RiderSetup } from './race';
import { createRng, nextFloat, type Rng } from './rng';
import { DEFAULT_PROFILE, type RiderId } from './rider';

export interface PelotonOptions {
  seed: number;
  /** AI riders, the player's rider not included. */
  size?: number;
  /** How many of the AI riders are sprinters. */
  sprinters?: number;
  /** Adds the player's rider, with the default profile, mid-peloton. */
  playerId?: RiderId;
  params?: Partial<EngineParams>;
}

/** Riders side by side on the grid. */
const GRID_WIDTH = 5;
/** Lateral spacing on the grid, m: wider than the draft so each line starts on its own. */
const GRID_LANE = 1;
/** Gap between grid rows, m. */
const GRID_ROW_GAP = 0.8;

export function createPeloton(options: PelotonOptions): RiderSetup[] {
  const params = { ...DEFAULT_PARAMS, ...options.params };
  const size = options.size ?? 25;
  const sprinters = Math.min(options.sprinters ?? 3, size);
  const rng = createRng(options.seed);

  const riders: RiderSetup[] = [];
  for (let i = 0; i < size; i++) {
    const sprinter = i < sprinters;
    riders.push({
      id: `ai-${String(i + 1).padStart(2, '0')}`,
      ai: { sprinter },
      profile: {
        thresholdPower: between(rng, 300, 350),
        mass: between(rng, 75, 90),
        dragArea: between(rng, 0.3, 0.34),
        sprintPeakRatio: sprinter ? between(rng, 3.2, 3.6) : between(rng, 2.4, 2.9),
      },
    });
  }
  if (options.playerId !== undefined) {
    riders.push({ id: options.playerId, profile: { ...DEFAULT_PROFILE } });
  }

  // Shuffle grid slots, then keep the player mid-peloton.
  const slots = riders.map((_, i) => i);
  for (let i = slots.length - 1; i > 0; i--) {
    const j = Math.floor(nextFloat(rng) * (i + 1));
    [slots[i], slots[j]] = [slots[j]!, slots[i]!];
  }
  if (options.playerId !== undefined) {
    const playerIndex = riders.length - 1;
    const middle = Math.floor(riders.length / 2);
    const at = slots.indexOf(playerIndex);
    [slots[at], slots[middle]] = [slots[middle]!, slots[at]!];
  }

  const rowLength = params.bikeLength + GRID_ROW_GAP;
  const rows = Math.ceil(riders.length / GRID_WIDTH);
  return slots.map((riderIndex, slot) => {
    const row = Math.floor(slot / GRID_WIDTH);
    const column = slot % GRID_WIDTH;
    return {
      ...riders[riderIndex]!,
      distance: (rows - 1 - row) * rowLength,
      lateral: (column - (GRID_WIDTH - 1) / 2) * GRID_LANE,
      speed: params.aiPaceSpeed,
    };
  });
}

function between(rng: Rng, min: number, max: number): number {
  return min + (max - min) * nextFloat(rng);
}
