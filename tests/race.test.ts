import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PARAMS,
  createPeloton,
  createRace,
  getRanking,
  getRider,
  isBonking,
  runFor,
  setCommand,
  setParams,
  setProfile,
  stepRace,
  takeGel,
  type Race,
} from '../src/engine';

const p = DEFAULT_PARAMS;

function pair(): Race {
  return createRace({
    seed: 7,
    riders: [
      { id: 'leader', distance: 100, speed: 11 },
      { id: 'follower', distance: 100 - p.bikeLength - p.followGap, speed: 11 },
    ],
  });
}

describe('race with draft', () => {
  it('a rider in the draft drains less than one in the wind', () => {
    const race = pair();
    setCommand(race, 'leader', { effort: 1 / p.effortMaxPowerRatio }); // threshold power
    setCommand(race, 'follower', { followWheel: true });
    runFor(race, 120);

    const leader = getRider(race, 'leader');
    const follower = getRider(race, 'follower');
    expect(follower.followTargetId).toBe('leader');
    expect(leader.distance - p.bikeLength - follower.distance).toBeLessThan(1);
    expect(follower.draft).toBeGreaterThan(0.2);
    expect(follower.power).toBeLessThan(leader.power * 0.8);
    expect(follower.energy.endurance).toBeGreaterThan(leader.energy.endurance);
  });

  it('follow wheel does not cover an attack on its own', () => {
    const race = pair();
    setCommand(race, 'leader', { effort: 0.7 });
    setCommand(race, 'follower', { followWheel: true });
    runFor(race, 20);
    setCommand(race, 'leader', { attacking: true });
    runFor(race, 10);
    const gap = getRider(race, 'leader').distance - getRider(race, 'follower').distance;
    expect(gap).toBeGreaterThan(p.bikeLength + p.draftRange);
  });
});

describe('attack from a wheel', () => {
  it('drops the wheel, so easing off does not bring the rider back behind it', () => {
    const race = pair();
    setCommand(race, 'leader', { effort: 0.6 });
    setCommand(race, 'follower', { followWheel: true, effort: 0.7 });
    runFor(race, 10);
    const follower = getRider(race, 'follower');
    expect(follower.followTargetId).toBe('leader');

    setCommand(race, 'follower', { attacking: true });
    runFor(race, 5);
    expect(follower.followTargetId).toBeNull();
    const lead = follower.distance - getRider(race, 'leader').distance;
    expect(lead).toBeGreaterThan(0);
    expect(lead).toBeLessThan(p.followDropGap);

    setCommand(race, 'follower', { attacking: false });
    runFor(race, 5);
    expect(follower.followTargetId).toBeNull();
    expect(follower.power).toBeCloseTo(
      0.7 * p.effortMaxPowerRatio * follower.profile.thresholdPower,
    );
  });
});

describe('live tuning', () => {
  it('changes one race without touching the defaults or other races', () => {
    const race = pair();
    const other = pair();
    setParams(race, { draftPeak: 0 });
    setProfile(race, 'leader', { sprintPeakRatio: 5 });
    stepRace(race);
    stepRace(other);
    expect(getRider(race, 'follower').draft).toBe(0);
    expect(getRider(other, 'follower').draft).toBeGreaterThan(0);
    expect(getRider(other, 'leader').profile.sprintPeakRatio).toBe(3);
    expect(DEFAULT_PARAMS.draftPeak).toBeGreaterThan(0);
  });
});

describe('sprint', () => {
  it('ramps power up to a peak, then decays as the attack gauge empties', () => {
    const race = createRace({ seed: 1, riders: [{ id: 's', speed: 12 }] });
    setCommand(race, 's', { effort: 0.7, attacking: true });
    stepRace(race);
    const start = getRider(race, 's').power;
    runFor(race, p.attackRampTime);
    const peak = getRider(race, 's').power;
    runFor(race, 15);
    const late = getRider(race, 's').power;
    expect(peak).toBeGreaterThan(start * 2);
    expect(late).toBeLessThan(peak * 0.75);
  });

  it('drops below threshold once the attack gauge is empty', () => {
    const race = createRace({ seed: 1, riders: [{ id: 's', speed: 12 }] });
    setCommand(race, 's', { effort: 0.7, attacking: true });
    runFor(race, 60);
    const rider = getRider(race, 's');
    expect(rider.energy.spent).toBe(true);
    expect(rider.power).toBeCloseTo(p.spentPowerRatio * rider.profile.thresholdPower);
  });
});

describe('emptied attack gauge', () => {
  it('caps power until the gauge has really recovered, even with the attack held', () => {
    const race = createRace({ seed: 1, riders: [{ id: 's', speed: 12 }] });
    const rider = getRider(race, 's');
    rider.energy.attack = 0.01;
    setCommand(race, 's', { effort: 1, attacking: true });
    runFor(race, 3);
    expect(rider.energy.spent).toBe(true);
    for (let i = 0; i < 60; i++) {
      stepRace(race);
      expect(rider.power).toBeCloseTo(p.spentPowerRatio * rider.profile.thresholdPower);
    }

    setCommand(race, 's', { effort: 0.5, attacking: false });
    runFor(race, p.spentRecoveryLevel / p.attackRefillRate + 1);
    expect(rider.energy.spent).toBe(false);
  });
});

describe('sprint launch timing', () => {
  /** Total of the player's positions over several sprints launched at that distance to go. */
  function positions(launchAt: number): number {
    let total = 0;
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const race = createRace({
        seed,
        stageLength: 1500,
        riders: createPeloton({ seed, playerId: 'player' }),
      });
      const player = getRider(race, 'player');
      setCommand(race, 'player', { followWheel: true, effort: 0.6 });
      while (player.finishTime === null) {
        if (race.stageLength - player.distance <= launchAt) {
          setCommand(race, 'player', { attacking: true, aero: true, effort: 1 });
        }
        stepRace(race);
      }
      total += getRanking(race).find((entry) => entry.riderId === 'player')!.position;
    }
    return total;
  }

  it('launching too early or too late loses places', () => {
    const wellTimed = positions(250);
    expect(positions(700)).toBeGreaterThan(wellTimed);
    expect(positions(80)).toBeGreaterThan(wellTimed);
  });
});

describe('bonk in a race', () => {
  it('emptying both gauges triggers the bonk and caps power', () => {
    const race = createRace({ seed: 1, riders: [{ id: 'a', speed: 11 }] });
    const rider = getRider(race, 'a');
    rider.energy.endurance = 0.02;
    rider.energy.attack = 0.05;
    setCommand(race, 'a', { effort: 1, attacking: true });
    runFor(race, 30);
    expect(isBonking(rider.energy)).toBe(true);
    expect(rider.power).toBeCloseTo(p.bonkPowerRatio * rider.profile.thresholdPower);
  });

  it('a gel taken in time avoids it', () => {
    const race = createRace({ seed: 1, riders: [{ id: 'a', speed: 11 }] });
    const rider = getRider(race, 'a');
    rider.energy.endurance = 0.05;
    setCommand(race, 'a', { effort: 1 });
    expect(takeGel(race, 'a', 'endurance')).toBe(true);
    runFor(race, 60);
    expect(rider.energy.endurance).toBeGreaterThan(0);
    expect(isBonking(rider.energy)).toBe(false);
  });
});

describe('determinism', () => {
  function play(seed: number): string {
    const race = createRace({
      seed,
      riders: [
        { id: 'a', distance: 20, speed: 11 },
        { id: 'b', distance: 18, speed: 11, lateral: 0.3 },
        { id: 'c', distance: 15, speed: 11, lateral: -0.5 },
      ],
    });
    const script: [number, () => void][] = [
      [0, () => setCommand(race, 'a', { effort: 0.85 })],
      [0, () => setCommand(race, 'b', { followWheel: true })],
      [0, () => setCommand(race, 'c', { effort: 0.9, steer: 0.4 })],
      [600, () => setCommand(race, 'c', { steer: 0, aero: true })],
      [1200, () => takeGel(race, 'a', 'attack')],
      [1800, () => setCommand(race, 'b', { attacking: true })],
      [2400, () => setCommand(race, 'c', { braking: true })],
    ];
    for (let tick = 0; tick < 3600; tick++) {
      for (const [at, action] of script) if (at === tick) action();
      stepRace(race);
    }
    return JSON.stringify(race);
  }

  it('same seed and commands give the same result', () => {
    expect(play(42)).toBe(play(42));
  });

  it('does not depend on the order riders are listed in', () => {
    const make = (ids: string[]) =>
      createRace({
        seed: 3,
        riders: ids.map((id) => ({
          id,
          distance: id === 'x' ? 10 : 10 - p.bikeLength - 0.5,
          speed: 11,
        })),
      });
    const forward = make(['x', 'y']);
    const reverse = make(['y', 'x']);
    for (const race of [forward, reverse]) {
      setCommand(race, 'x', { effort: 0.8 });
      setCommand(race, 'y', { followWheel: true });
      runFor(race, 30);
    }
    expect(getRider(reverse, 'y')).toEqual(getRider(forward, 'y'));
  });
});
