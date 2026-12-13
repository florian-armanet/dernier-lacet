import type { AiState } from './ai';
import type { Energy } from './energy';

export type RiderId = string;

/** A rider's physical abilities. */
export interface RiderProfile {
  /** Power the rider can hold for about an hour, W. */
  thresholdPower: number;
  /** Rider plus bike, kg. */
  mass: number;
  /** Drag area (CdA) on the hoods, m². */
  dragArea: number;
  /** Peak sprint power, as a ratio of threshold power. */
  sprintPeakRatio: number;
}

export const DEFAULT_PROFILE: Readonly<RiderProfile> = Object.freeze({
  thresholdPower: 320,
  mass: 83,
  dragArea: 0.32,
  sprintPeakRatio: 3,
});

/** What the rider is asked to do; held until changed. */
export interface RiderCommand {
  /** Effort level, 0..1 (continuous on gamepad, in steps on keyboard). */
  effort: number;
  /** Lateral movement, -1 (left) to 1 (right). */
  steer: number;
  braking: boolean;
  /** Attack input held; near the line this is the sprint. */
  attacking: boolean;
  aero: boolean;
  followWheel: boolean;
}

export const IDLE_COMMAND: Readonly<RiderCommand> = Object.freeze({
  effort: 0,
  steer: 0,
  braking: false,
  attacking: false,
  aero: false,
  followWheel: false,
});

export interface Rider {
  id: RiderId;
  profile: RiderProfile;
  /** Front wheel position along the road, m. */
  distance: number;
  /** Offset from the road centre, m (positive to the right). */
  lateral: number;
  /** m/s. */
  speed: number;
  /** Power produced during the last timestep, W. */
  power: number;
  /** Drag reduction during the last timestep, 0..1. */
  draft: number;
  /** Attack ramp, 0 (effort level power) to 1 (full attack power). */
  attackRamp: number;
  /** Wheel locked onto by follow wheel, if any. */
  followTargetId: RiderId | null;
  energy: Energy;
  command: RiderCommand;
  /** Race time when the front wheel crossed the finish line, s; null until then. */
  finishTime: number | null;
  /** AI state; null for the player's rider. */
  ai: AiState | null;
}
