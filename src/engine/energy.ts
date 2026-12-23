// Two energy gauges, gels and the bonk (ADR 0003).
// Gauges run from 0 (empty) to 1 (full). Power is expressed as a ratio of the
// rider's threshold power.
import type { EngineParams } from './params';

export type GaugeKind = 'endurance' | 'attack';

export interface PendingGel {
  kind: GaugeKind;
  /** Seconds before the gel takes effect. */
  remaining: number;
}

export interface Energy {
  endurance: number;
  attack: number;
  gels: Record<GaugeKind, number>;
  pendingGels: PendingGel[];
  /** Whether the attack gauge emptied and has not recovered enough yet. */
  spent: boolean;
  /** Seconds of bonk left; 0 when not bonking. */
  bonkRemaining: number;
}

export function createEnergy(params: EngineParams): Energy {
  return {
    endurance: 1,
    attack: 1,
    gels: { endurance: params.gelsPerGauge, attack: params.gelsPerGauge },
    pendingGels: [],
    spent: false,
    bonkRemaining: 0,
  };
}

export function isBonking(energy: Energy): boolean {
  return energy.bonkRemaining > 0;
}

/** Highest power ratio the rider can produce right now. */
export function powerRatioCap(energy: Energy, params: EngineParams): number {
  if (isBonking(energy)) return params.bonkPowerRatio;
  // A rider who has emptied the attack gauge stays capped until it refills to a
  // usable level; otherwise the first drop back would allow attacking again.
  if (energy.spent) return params.spentPowerRatio;
  return Infinity;
}

/** Power ratio of an attack at full ramp: decays as the attack gauge empties. */
export function attackPowerRatio(
  energy: Energy,
  sprintPeakRatio: number,
  params: EngineParams,
): number {
  const base = params.attackDrainStart;
  return base + (sprintPeakRatio - base) * Math.sqrt(energy.attack);
}

/** Starts a gel if one is left for that gauge. Returns whether it was taken. */
export function takeGel(energy: Energy, kind: GaugeKind, params: EngineParams): boolean {
  if (energy.gels[kind] <= 0) return false;
  energy.gels[kind] -= 1;
  energy.pendingGels.push({ kind, remaining: params.gelDelay });
  return true;
}

/** Advances gauges, gels and bonk by one timestep at the given power ratio. */
export function updateEnergy(
  energy: Energy,
  powerRatio: number,
  params: EngineParams,
  dt: number,
): void {
  // Endurance: drains above its start, refills very slowly below it. Once it
  // is empty, the cost of sustained effort falls on the attack gauge.
  const sustained = powerRatio - params.enduranceDrainStart;
  if (sustained > 0) {
    const drain = params.enduranceDrainRate * sustained * dt;
    const overflow = Math.max(0, drain - energy.endurance);
    energy.endurance = Math.max(0, energy.endurance - drain);
    energy.attack = Math.max(0, energy.attack - overflow);
  } else {
    energy.endurance = Math.min(1, energy.endurance + params.enduranceRefillRate * dt);
  }

  // Attack: drains fast above its start, refills during recovery as long as
  // there is endurance left to recover with.
  const intense = powerRatio - params.attackDrainStart;
  if (intense > 0) {
    energy.attack = Math.max(0, energy.attack - params.attackDrainRate * intense * dt);
  } else if (powerRatio < params.attackRecoveryBelow && energy.endurance > 0) {
    energy.attack = Math.min(1, energy.attack + params.attackRefillRate * dt);
  }

  // Gels take effect after their delay.
  for (const gel of energy.pendingGels) {
    gel.remaining -= dt;
    if (gel.remaining <= 0) {
      if (gel.kind === 'endurance') {
        energy.endurance = Math.min(1, energy.endurance + params.enduranceGelAmount);
      } else {
        energy.attack = Math.min(1, energy.attack + params.attackGelAmount);
      }
    }
  }
  energy.pendingGels = energy.pendingGels.filter((gel) => gel.remaining > 0);

  if (energy.attack <= 0) energy.spent = true;
  else if (energy.attack >= params.spentRecoveryLevel) energy.spent = false;

  // Bonk: both gauges empty caps power for a while.
  if (isBonking(energy)) {
    energy.bonkRemaining = Math.max(0, energy.bonkRemaining - dt);
  } else if (energy.endurance <= 0 && energy.attack <= 0) {
    energy.bonkRemaining = params.bonkDuration;
  }
}
