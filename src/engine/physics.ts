// Simplified cycling power equation on flat road: rolling resistance plus air
// drag, with the draft reducing drag (ADR 0003).
import type { EngineParams } from './params';

export const GRAVITY = 9.81;

export interface Body {
  /** Rider plus bike, kg. */
  mass: number;
  /** Drag area (CdA), m². */
  dragArea: number;
}

/** Body of a rider on the hoods or in aero position. */
export function riderBody(
  profile: { mass: number; dragArea: number },
  aero: boolean,
  params: EngineParams,
): Body {
  const dragFactor = aero ? params.aeroDragFactor : 1;
  return { mass: profile.mass, dragArea: profile.dragArea * dragFactor };
}

/** Force opposing motion at a given speed, N. */
export function resistiveForce(
  speed: number,
  body: Body,
  draft: number,
  params: EngineParams,
): number {
  const rolling = params.rollingResistance * body.mass * GRAVITY;
  const air = 0.5 * params.airDensity * body.dragArea * (1 - draft) * speed * speed;
  return rolling + air;
}

/** Power needed to hold a steady speed, W. */
export function powerToHoldSpeed(
  speed: number,
  body: Body,
  draft: number,
  params: EngineParams,
): number {
  return resistiveForce(speed, body, draft, params) * speed;
}

/** Draft saving: share of the power needed at this speed that the draft spares, 0..1. */
export function draftSaving(
  speed: number,
  body: Body,
  draft: number,
  params: EngineParams,
): number {
  return 1 - resistiveForce(speed, body, draft, params) / resistiveForce(speed, body, 0, params);
}

/** Speed after one timestep under the given power and brake force. */
export function nextSpeed(
  speed: number,
  power: number,
  brakeForce: number,
  body: Body,
  draft: number,
  params: EngineParams,
  dt: number,
): number {
  const drive = power / Math.max(speed, params.minDriveSpeed);
  const force = drive - resistiveForce(speed, body, draft, params) - brakeForce;
  return Math.max(0, speed + (force / body.mass) * dt);
}
