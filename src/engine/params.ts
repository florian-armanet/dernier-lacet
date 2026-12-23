// Every tunable value of the race engine lives here, so the feel-tuning debug
// panel (phase 1, step 7) can adjust them live. Units are SI unless stated.

/** Fixed simulation timestep, in seconds. */
export const FIXED_TIMESTEP = 1 / 60;

export interface EngineParams {
  // Physics
  /** Rolling resistance coefficient (Crr). */
  rollingResistance: number;
  /** Air density, kg/m³. */
  airDensity: number;
  /** Drag area multiplier in aero position. */
  aeroDragFactor: number;
  /** Deceleration added by the brakes, m/s². */
  brakeDeceleration: number;
  /** Speed below which drive force stops growing as power / speed, m/s. */
  minDriveSpeed: number;

  // Road and positioning
  roadWidth: number;
  /** Lateral speed when moving across the road, m/s. */
  lateralSpeed: number;
  /** Distance from front wheel to rear wheel of a bike, m. */
  bikeLength: number;

  // Draft (ADR 0003)
  /** Drag reduction behind a single wheel at the best gap (0..1). */
  draftPeak: number;
  /** Gap behind a rear wheel where the draft is strongest, m. */
  draftBestGap: number;
  /** Gap at which the draft has faded out, m. */
  draftRange: number;
  /** Lateral offset at which the draft has faded out, m. */
  draftWidth: number;
  /** Maximum total drag reduction when several riders stack up (0..1). */
  draftCap: number;

  // Follow wheel
  /** Gap the follow wheel controller holds, m. */
  followGap: number;
  /** Gaps beyond which a wheel cannot be locked onto, m. */
  followMaxLockGap: number;
  /** Gap beyond which a locked wheel is lost, m. */
  followDropGap: number;
  /** Highest power the follow wheel controller asks for, as a ratio of threshold power. */
  followMaxPowerRatio: number;

  // Effort
  /** Power at full effort level, as a ratio of threshold power. */
  effortMaxPowerRatio: number;
  /** Time to ramp from effort level power to attack power, s. */
  attackRampTime: number;
  /** Time for the attack ramp to fall back once released, s. */
  attackReleaseTime: number;

  // Gauges (0 = empty, 1 = full)
  /** Power ratio above which the endurance gauge drains. */
  enduranceDrainStart: number;
  /** Endurance drained per second per unit of power ratio above the start. */
  enduranceDrainRate: number;
  /** Endurance refilled per second below the drain start. */
  enduranceRefillRate: number;
  /** Power ratio above which the attack gauge drains. */
  attackDrainStart: number;
  /** Attack gauge drained per second per unit of power ratio above the start. */
  attackDrainRate: number;
  /** Power ratio below which the attack gauge refills. */
  attackRecoveryBelow: number;
  /** Attack gauge refilled per second during recovery. */
  attackRefillRate: number;
  /** Power cap once the attack gauge has emptied, as a ratio of threshold power. */
  spentPowerRatio: number;
  /** Attack gauge level that lifts the cap again. */
  spentRecoveryLevel: number;

  // Gels
  gelsPerGauge: number;
  /** Delay before a gel takes effect, s. */
  gelDelay: number;
  enduranceGelAmount: number;
  attackGelAmount: number;

  // Bonk
  /** Power cap during a bonk, as a ratio of threshold power. */
  bonkPowerRatio: number;
  /** Bonk duration, s. */
  bonkDuration: number;

  // Finish
  /** Power once past the finish line, as a ratio of threshold power. */
  cooldownPowerRatio: number;

  // AI riders
  /** Speed the AI peloton holds, m/s. */
  aiPaceSpeed: number;
  /** Speed the AI peloton winds up to near the finish, m/s. */
  aiFinalPaceSpeed: number;
  /** Distance to go from which the pace winds up, m. */
  aiFinalPaceDistance: number;
  /** Seconds between an AI rider's moves across the peloton (min, max). */
  aiMoveIntervalMin: number;
  aiMoveIntervalMax: number;
  /** Extra power while moving up or dropping back, as a ratio of threshold power. */
  aiMovePowerRatio: number;
  /** Distance to go from which sprinters only move up, m. */
  aiSprinterPositioningDistance: number;
  /** Distance to go at which a sprinter launches (min, max), m. */
  aiSprintLaunchMin: number;
  aiSprintLaunchMax: number;
  /** Endurance gauge level under which an AI rider takes an endurance gel. */
  aiGelThreshold: number;
}

export const DEFAULT_PARAMS: Readonly<EngineParams> = Object.freeze({
  rollingResistance: 0.004,
  airDensity: 1.225,
  aeroDragFactor: 0.85,
  brakeDeceleration: 4,
  minDriveSpeed: 1,

  roadWidth: 8,
  lateralSpeed: 1.5,
  bikeLength: 1.75,

  draftPeak: 0.35,
  draftBestGap: 0.5,
  draftRange: 3,
  draftWidth: 0.8,
  draftCap: 0.55,

  followGap: 0.5,
  followMaxLockGap: 10,
  followDropGap: 15,
  followMaxPowerRatio: 1.2,

  effortMaxPowerRatio: 1.2,
  attackRampTime: 1.5,
  attackReleaseTime: 0.5,

  enduranceDrainStart: 0.75,
  enduranceDrainRate: 1 / 150,
  enduranceRefillRate: 0.0005,
  attackDrainStart: 1.2,
  attackDrainRate: 0.1,
  attackRecoveryBelow: 1,
  attackRefillRate: 0.01,
  spentPowerRatio: 0.6,
  spentRecoveryLevel: 0.1,

  gelsPerGauge: 2,
  gelDelay: 15,
  enduranceGelAmount: 0.35,
  attackGelAmount: 0.5,

  bonkPowerRatio: 0.55,
  bonkDuration: 45,

  cooldownPowerRatio: 0.5,

  aiPaceSpeed: 11.1,
  aiFinalPaceSpeed: 12.5,
  aiFinalPaceDistance: 1500,
  aiMoveIntervalMin: 4,
  aiMoveIntervalMax: 14,
  aiMovePowerRatio: 0.12,
  aiSprinterPositioningDistance: 2000,
  aiSprintLaunchMin: 150,
  aiSprintLaunchMax: 300,
  aiGelThreshold: 0.25,
});
