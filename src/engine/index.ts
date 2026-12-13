// Race engine entry point: pure simulation, no Three.js and no DOM (ADR 0002).
export const ENGINE_VERSION = '0.1.0';

export { draftFor, wheelDraft, type DraftPosition } from './draft';
export { attackPowerRatio, isBonking, type Energy, type GaugeKind } from './energy';
export { DEFAULT_PARAMS, FIXED_TIMESTEP, type EngineParams } from './params';
export { powerToHoldSpeed, type Body } from './physics';
export {
  createRace,
  getRider,
  runFor,
  setCommand,
  stepRace,
  takeGel,
  type Race,
  type RaceSetup,
  type RiderSetup,
} from './race';
export {
  DEFAULT_PROFILE,
  IDLE_COMMAND,
  type Rider,
  type RiderCommand,
  type RiderId,
  type RiderProfile,
} from './rider';
