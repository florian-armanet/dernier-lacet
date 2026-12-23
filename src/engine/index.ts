// Race engine entry point: pure simulation, no Three.js and no DOM (ADR 0002).
export const ENGINE_VERSION = '0.1.0';

export { draftFor, wheelDraft, type DraftPosition } from './draft';
export { attackPowerRatio, isBonking, type Energy, type GaugeKind } from './energy';
export { DEFAULT_PARAMS, FIXED_TIMESTEP, type EngineParams } from './params';
export { draftSaving, powerToHoldSpeed, riderBody, type Body } from './physics';
export { createPeloton, type PelotonOptions } from './peloton';
export {
  DEFAULT_STAGE_LENGTH,
  createRace,
  getRanking,
  getRider,
  isRaceOver,
  runFor,
  setCommand,
  setParams,
  setProfile,
  simulateRace,
  stepRace,
  takeGel,
  type Race,
  type RaceSetup,
  type RankingEntry,
  type RiderSetup,
  type SimulatedRace,
} from './race';
export {
  DEFAULT_PROFILE,
  IDLE_COMMAND,
  type Rider,
  type RiderCommand,
  type RiderId,
  type RiderProfile,
} from './rider';
