import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PARAMS,
  DEFAULT_PROFILE,
  createRace,
  draftSaving,
  getRider,
  powerToHoldSpeed,
  runFor,
  setCommand,
} from '../src/engine';

const body = { mass: DEFAULT_PROFILE.mass, dragArea: DEFAULT_PROFILE.dragArea };

describe('power-to-speed model', () => {
  it('needs about 300 W to hold 40 km/h alone on the flat', () => {
    const power = powerToHoldSpeed(40 / 3.6, body, 0, DEFAULT_PARAMS);
    expect(power).toBeGreaterThan(270);
    expect(power).toBeLessThan(330);
  });

  it('needs less power in the draft', () => {
    const inWind = powerToHoldSpeed(12.5, body, 0, DEFAULT_PARAMS);
    const sheltered = powerToHoldSpeed(12.5, body, 0.35, DEFAULT_PARAMS);
    expect(sheltered).toBeLessThan(inWind * 0.75);
  });

  it('reports the share of power the draft saves', () => {
    const inWind = powerToHoldSpeed(12.5, body, 0, DEFAULT_PARAMS);
    const sheltered = powerToHoldSpeed(12.5, body, 0.35, DEFAULT_PARAMS);
    const saving = draftSaving(12.5, body, 0.35, DEFAULT_PARAMS);
    expect(saving).toBeCloseTo(1 - sheltered / inWind);
    expect(draftSaving(12.5, body, 0, DEFAULT_PARAMS)).toBe(0);
    expect(draftSaving(0, body, 0.35, DEFAULT_PARAMS)).toBe(0);
    expect(draftSaving(5, body, 0.35, DEFAULT_PARAMS)).toBeLessThan(saving);
  });

  it('settles at the speed where power matches resistance', () => {
    const race = createRace({ seed: 1, riders: [{ id: 'a', speed: 8 }] });
    setCommand(race, 'a', {
      effort: 300 / DEFAULT_PROFILE.thresholdPower / DEFAULT_PARAMS.effortMaxPowerRatio,
    });
    runFor(race, 120);
    const rider = getRider(race, 'a');
    expect(powerToHoldSpeed(rider.speed, body, 0, DEFAULT_PARAMS)).toBeCloseTo(300, 0);
  });

  it('goes faster in aero position at the same effort', () => {
    const race = createRace({
      seed: 1,
      riders: [
        { id: 'hoods', speed: 10 },
        { id: 'aero', speed: 10, lateral: 3 },
      ],
    });
    setCommand(race, 'hoods', { effort: 0.7 });
    setCommand(race, 'aero', { effort: 0.7, aero: true });
    runFor(race, 60);
    expect(getRider(race, 'aero').speed).toBeGreaterThan(getRider(race, 'hoods').speed);
  });

  it('slows down faster when braking than when coasting', () => {
    const race = createRace({
      seed: 1,
      riders: [
        { id: 'coast', speed: 12 },
        { id: 'brake', speed: 12, lateral: 3 },
      ],
    });
    setCommand(race, 'brake', { braking: true, effort: 1 });
    runFor(race, 2);
    expect(getRider(race, 'brake').speed).toBeLessThan(getRider(race, 'coast').speed - 5);
    expect(getRider(race, 'brake').power).toBe(0);
  });
});
