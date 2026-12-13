// AI riders (phase 1): hold the peloton's pace, sit in the draft, move around
// the peloton, take gels, and sprinters launch in the last few hundred metres.
// The AI only writes its own rider's command, like the player's input does.
import { takeGel } from './energy';
import type { EngineParams } from './params';
import { powerToHoldSpeed, riderBody } from './physics';
import type { Race } from './race';
import { createRng, nextFloat, type Rng } from './rng';
import type { Rider, RiderId } from './rider';

export interface AiState {
  sprinter: boolean;
  /** Each AI rider draws from its own generator, so the order riders are listed in never matters. */
  rng: Rng;
  /** Lateral position the rider is heading for, or null while sitting in. */
  moveTarget: number | null;
  /** +1 to move up the peloton, -1 to drop back. */
  moveDirection: number;
  /** Race time at which the current move ends, or the next one starts, s. */
  nextMoveAt: number;
  /** Distance to go at which a sprinter launches, m; 0 for other riders. */
  launchDistance: number;
  launched: boolean;
}

export function createAiState(
  id: RiderId,
  seed: number,
  sprinter: boolean,
  params: EngineParams,
): AiState {
  const rng = createRng((seed ^ hashId(id)) >>> 0);
  const launchDistance = sprinter
    ? between(rng, params.aiSprintLaunchMin, params.aiSprintLaunchMax)
    : 0;
  return {
    sprinter,
    rng,
    moveTarget: null,
    moveDirection: 1,
    nextMoveAt: between(rng, params.aiMoveIntervalMin, params.aiMoveIntervalMax),
    launchDistance,
    launched: false,
  };
}

/** Sets an AI rider's command for the coming timestep. Reads others' positions only. */
export function driveAi(race: Race, rider: Rider): void {
  const ai = rider.ai;
  if (!ai || rider.finishTime !== null) return;
  const { params } = race;
  const { command, energy } = rider;
  const toGo = race.stageLength - rider.distance;
  const halfRoad = params.roadWidth / 2 - 0.5;

  if (
    energy.endurance < params.aiGelThreshold &&
    !energy.pendingGels.some((gel) => gel.kind === 'endurance')
  ) {
    takeGel(energy, 'endurance', params);
  }

  if (ai.sprinter && toGo <= ai.launchDistance) {
    if (!ai.launched) {
      ai.launched = true;
      ai.moveTarget = clamp(rider.lateral + freeSide(race, rider) * 1.2, -halfRoad, halfRoad);
    }
    command.followWheel = false;
    command.attacking = true;
    command.aero = true;
    command.effort = 1;
    command.steer = steerToward(rider.lateral, ai.moveTarget ?? rider.lateral);
    return;
  }

  // Moves across the peloton: leave the wheel, change line, ride a bit harder
  // to move up or a bit easier to drop back.
  if (race.time >= ai.nextMoveAt) {
    if (ai.moveTarget === null) {
      ai.moveTarget = between(ai.rng, -halfRoad, halfRoad);
      const positioning = ai.sprinter && toGo <= params.aiSprinterPositioningDistance;
      ai.moveDirection = positioning || nextFloat(ai.rng) < 0.5 ? 1 : -1;
      ai.nextMoveAt = race.time + between(ai.rng, 2, 5);
    } else {
      ai.moveTarget = null;
      ai.nextMoveAt =
        race.time + between(ai.rng, params.aiMoveIntervalMin, params.aiMoveIntervalMax);
    }
  }

  const pace = toGo <= params.aiFinalPaceDistance ? params.aiFinalPaceSpeed : params.aiPaceSpeed;
  let powerRatio = paceRatio(rider, pace, params);
  if (ai.moveTarget !== null) {
    command.followWheel = false;
    command.steer = steerToward(rider.lateral, ai.moveTarget);
    powerRatio += ai.moveDirection * params.aiMovePowerRatio;
  } else {
    command.followWheel = true;
    command.steer = 0;
  }
  command.effort = clamp(powerRatio / params.effortMaxPowerRatio, 0, 1);
  command.attacking = false;
  command.aero = false;
  command.braking = false;
}

/** Power ratio that brings the rider to the given speed and holds it. */
function paceRatio(rider: Rider, speed: number, params: EngineParams): number {
  const body = riderBody(rider.profile, false, params);
  const hold = powerToHoldSpeed(speed, body, rider.draft, params);
  const accelerate =
    rider.profile.mass * ((speed - rider.speed) / 2) * Math.max(rider.speed, params.minDriveSpeed);
  return (hold + accelerate) / rider.profile.thresholdPower;
}

/** -1 or +1: the side with fewer riders just ahead. */
function freeSide(race: Race, rider: Rider): number {
  let left = 0;
  let right = 0;
  for (const other of race.riders) {
    if (other === rider) continue;
    const ahead = other.distance - rider.distance;
    if (ahead < 0 || ahead > 10) continue;
    if (other.lateral < rider.lateral) left += 1;
    else right += 1;
  }
  if (left === right) return nextFloat(rider.ai!.rng) < 0.5 ? -1 : 1;
  return left < right ? -1 : 1;
}

function steerToward(lateral: number, target: number): number {
  return clamp((target - lateral) / 0.5, -1, 1);
}

function between(rng: Rng, min: number, max: number): number {
  return min + (max - min) * nextFloat(rng);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** FNV-1a hash of a rider id. */
function hashId(id: RiderId): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < id.length; i++) {
    hash ^= id.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}
