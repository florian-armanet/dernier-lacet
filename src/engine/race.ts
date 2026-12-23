// Race state and its fixed-timestep update. Callers read state and send
// commands; nothing else flows back into the engine (ADR 0002).
import { createAiState, driveAi } from './ai';
import { draftFor } from './draft';
import {
  attackPowerRatio,
  createEnergy,
  powerRatioCap,
  takeGel as takeGelFromEnergy,
  updateEnergy,
  type GaugeKind,
} from './energy';
import { DEFAULT_PARAMS, FIXED_TIMESTEP, type EngineParams } from './params';
import { nextSpeed, resistiveForce, riderBody, type Body } from './physics';
import { createRng, type Rng } from './rng';
import {
  DEFAULT_PROFILE,
  IDLE_COMMAND,
  type Rider,
  type RiderCommand,
  type RiderId,
  type RiderProfile,
} from './rider';

export interface RiderSetup {
  id: RiderId;
  profile?: Partial<RiderProfile>;
  distance?: number;
  lateral?: number;
  speed?: number;
  /** Present for a rider driven by the AI; absent for the player's rider. */
  ai?: { sprinter?: boolean };
}

/** Default stage length of the prototype, m. */
export const DEFAULT_STAGE_LENGTH = 9000;

export interface RaceSetup {
  seed: number;
  riders: readonly RiderSetup[];
  /** Distance from the start to the finish line, m. */
  stageLength?: number;
  params?: Partial<EngineParams>;
}

export interface Race {
  params: EngineParams;
  stageLength: number;
  tick: number;
  /** Seconds since the start. */
  time: number;
  riders: Rider[];
  rng: Rng;
}

export function createRace(setup: RaceSetup): Race {
  const params: EngineParams = { ...DEFAULT_PARAMS, ...setup.params };
  const ids = new Set<RiderId>();
  const riders = setup.riders.map((rider): Rider => {
    if (ids.has(rider.id)) throw new Error(`Duplicate rider id: ${rider.id}`);
    ids.add(rider.id);
    return {
      id: rider.id,
      profile: { ...DEFAULT_PROFILE, ...rider.profile },
      distance: rider.distance ?? 0,
      lateral: rider.lateral ?? 0,
      speed: rider.speed ?? 0,
      power: 0,
      draft: 0,
      attackRamp: 0,
      followTargetId: null,
      energy: createEnergy(params),
      command: { ...IDLE_COMMAND },
      finishTime: null,
      ai: rider.ai ? createAiState(rider.id, setup.seed, rider.ai.sprinter ?? false, params) : null,
    };
  });
  return {
    params,
    stageLength: setup.stageLength ?? DEFAULT_STAGE_LENGTH,
    tick: 0,
    time: 0,
    riders,
    rng: createRng(setup.seed),
  };
}

export function getRider(race: Race, id: RiderId): Rider {
  const rider = race.riders.find((r) => r.id === id);
  if (!rider) throw new Error(`Unknown rider id: ${id}`);
  return rider;
}

/** Changes part of a rider's held command. */
export function setCommand(race: Race, id: RiderId, command: Partial<RiderCommand>): void {
  const rider = getRider(race, id);
  Object.assign(rider.command, command);
}

/** Changes engine parameters mid-race, for feel tuning. */
export function setParams(race: Race, params: Partial<EngineParams>): void {
  Object.assign(race.params, params);
}

/** Changes a rider's abilities mid-race, for feel tuning. */
export function setProfile(race: Race, id: RiderId, profile: Partial<RiderProfile>): void {
  Object.assign(getRider(race, id).profile, profile);
}

/** Takes a gel for one gauge. Returns false when none is left. */
export function takeGel(race: Race, id: RiderId, kind: GaugeKind): boolean {
  return takeGelFromEnergy(getRider(race, id).energy, kind, race.params);
}

/** Advances the race by one fixed timestep. */
export function stepRace(race: Race): void {
  const { params, riders } = race;
  const dt = FIXED_TIMESTEP;

  // Every decision reads the state at the start of the tick, so the order of
  // riders in the array never changes the result. AI riders only write their
  // own command, like the player's input.
  for (const rider of riders) driveAi(race, rider);
  const drafts = riders.map((rider) => draftFor(rider, riders, params));
  const decisions = riders.map((rider, i) => decide(race, rider, drafts[i] ?? 0));

  riders.forEach((rider, i) => {
    const draft = drafts[i] ?? 0;
    const { power, lateral, brakeForce } = decisions[i]!;
    updateEnergy(rider.energy, power / rider.profile.thresholdPower, params, dt);
    rider.speed = nextSpeed(rider.speed, power, brakeForce, body(rider, params), draft, params, dt);
    const previous = rider.distance;
    rider.distance += rider.speed * dt;
    if (rider.finishTime === null && rider.distance >= race.stageLength) {
      // Interpolate within the timestep so riders crossing on the same tick are told apart.
      const fraction = (race.stageLength - previous) / (rider.distance - previous);
      rider.finishTime = race.time + fraction * dt;
    }
    rider.lateral = lateral;
    rider.power = power;
    rider.draft = draft;
  });

  race.tick += 1;
  race.time = race.tick * dt;
}

/** Whether every rider has crossed the finish line. */
export function isRaceOver(race: Race): boolean {
  return race.riders.every((rider) => rider.finishTime !== null);
}

export interface RankingEntry {
  /** 1 for the winner. */
  position: number;
  riderId: RiderId;
  /** Null for a rider who has not finished. */
  finishTime: number | null;
}

/** Riders by finish time, then riders still racing, furthest first. */
export function getRanking(race: Race): RankingEntry[] {
  const order = [...race.riders].sort((a, b) => {
    if (a.finishTime !== null && b.finishTime !== null) {
      return a.finishTime - b.finishTime || compareIds(a.id, b.id);
    }
    if (a.finishTime !== null) return -1;
    if (b.finishTime !== null) return 1;
    return b.distance - a.distance || compareIds(a.id, b.id);
  });
  return order.map((rider, i) => ({
    position: i + 1,
    riderId: rider.id,
    finishTime: rider.finishTime,
  }));
}

export interface SimulatedRace {
  race: Race;
  ranking: RankingEntry[];
}

/**
 * Resolves a whole race headless, as fast as possible. Every rider is driven
 * by the AI, the player's rider included. Stops once every rider has finished
 * or after `maxSeconds` of race time.
 */
export function simulateRace(setup: RaceSetup, maxSeconds?: number): SimulatedRace {
  const race = createRace({
    ...setup,
    riders: setup.riders.map((rider) => ({ ...rider, ai: rider.ai ?? {} })),
  });
  const limit = maxSeconds ?? race.stageLength / 4;
  const maxTicks = Math.round(limit / FIXED_TIMESTEP);
  while (!isRaceOver(race) && race.tick < maxTicks) stepRace(race);
  return { race, ranking: getRanking(race) };
}

/** Advances the race by whole timesteps covering the given duration. */
export function runFor(race: Race, seconds: number): void {
  const ticks = Math.round(seconds / FIXED_TIMESTEP);
  for (let i = 0; i < ticks; i++) stepRace(race);
}

interface Decision {
  power: number;
  lateral: number;
  brakeForce: number;
}

function body(rider: Rider, params: EngineParams): Body {
  return riderBody(rider.profile, rider.command.aero, params);
}

function compareIds(a: RiderId, b: RiderId): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function decide(race: Race, rider: Rider, draft: number): Decision {
  const { params } = race;
  const { command, profile, energy } = rider;
  const dt = FIXED_TIMESTEP;
  const halfRoad = params.roadWidth / 2;

  // Past the finish line the race is over: the rider eases off in a straight line.
  if (rider.finishTime !== null) {
    rider.attackRamp = 0;
    rider.followTargetId = null;
    const cooldown = Math.min(params.cooldownPowerRatio, powerRatioCap(energy, params));
    return { power: cooldown * profile.thresholdPower, lateral: rider.lateral, brakeForce: 0 };
  }

  // Attack ramp: held input ramps up, release falls back quickly.
  rider.attackRamp = command.attacking
    ? Math.min(1, rider.attackRamp + dt / params.attackRampTime)
    : Math.max(0, rider.attackRamp - dt / params.attackReleaseTime);

  const target = updateFollowTarget(race, rider);

  let powerRatio: number;
  let lateral = rider.lateral + clamp(command.steer, -1, 1) * params.lateralSpeed * dt;
  if (target && rider.attackRamp === 0) {
    powerRatio = followPower(rider, target, draft, params) / profile.thresholdPower;
    const step = params.lateralSpeed * dt;
    lateral = rider.lateral + clamp(target.lateral - rider.lateral, -step, step);
  } else {
    powerRatio = clamp(command.effort, 0, 1) * params.effortMaxPowerRatio;
  }

  if (rider.attackRamp > 0) {
    const attack = attackPowerRatio(energy, profile.sprintPeakRatio, params);
    powerRatio += (Math.max(attack, powerRatio) - powerRatio) * rider.attackRamp;
  }

  powerRatio = Math.min(powerRatio, powerRatioCap(energy, params));
  let brakeForce = 0;
  if (command.braking) {
    powerRatio = 0;
    brakeForce = profile.mass * params.brakeDeceleration;
  }

  return {
    power: powerRatio * profile.thresholdPower,
    lateral: clamp(lateral, -halfRoad, halfRoad),
    brakeForce,
  };
}

/** Locks onto, keeps or drops the wheel ahead according to the command. */
function updateFollowTarget(race: Race, rider: Rider): Rider | null {
  const { params } = race;
  // An attack drops the wheel: easing off must not bring the rider back behind it.
  if (!rider.command.followWheel || rider.command.attacking) {
    rider.followTargetId = null;
    return null;
  }

  if (rider.followTargetId !== null) {
    const current = race.riders.find((r) => r.id === rider.followTargetId);
    if (current && gapTo(rider, current, params) <= params.followDropGap) return current;
    rider.followTargetId = null;
  }

  // Lock onto the closest wheel ahead roughly in line with the rider.
  let best: Rider | null = null;
  let bestGap = Infinity;
  for (const other of race.riders) {
    if (other === rider) continue;
    const gap = gapTo(rider, other, params);
    const inLine = Math.abs(other.lateral - rider.lateral) < params.draftWidth;
    if (
      inLine &&
      gap >= -params.bikeLength / 2 &&
      gap <= params.followMaxLockGap &&
      gap < bestGap
    ) {
      best = other;
      bestGap = gap;
    }
  }
  rider.followTargetId = best?.id ?? null;
  return best;
}

/** Gap from a rider's front wheel to another rider's rear wheel, m. */
function gapTo(rider: Rider, ahead: Rider, params: EngineParams): number {
  return ahead.distance - params.bikeLength - rider.distance;
}

/** Power that closes the gap to the wheel ahead, capped so it never covers an attack. */
function followPower(rider: Rider, target: Rider, draft: number, params: EngineParams): number {
  const gapError = gapTo(rider, target, params) - params.followGap;
  const desiredSpeed = target.speed + clamp(0.5 * gapError, -2, 2);
  const acceleration = (desiredSpeed - rider.speed) / 0.5;
  const force = resistiveForce(rider.speed, body(rider, params), draft, params);
  const power =
    (force + rider.profile.mass * acceleration) * Math.max(rider.speed, params.minDriveSpeed);
  return clamp(power, 0, params.followMaxPowerRatio * rider.profile.thresholdPower);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
