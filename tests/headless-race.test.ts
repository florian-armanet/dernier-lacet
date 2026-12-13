import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PARAMS,
  createPeloton,
  createRace,
  getRanking,
  getRider,
  isRaceOver,
  runFor,
  setCommand,
  simulateRace,
  stepRace,
} from '../src/engine';

const p = DEFAULT_PARAMS;

describe('simulated race', () => {
  const peloton = createPeloton({ seed: 11, playerId: 'player' });
  const { race, ranking } = simulateRace({ seed: 11, riders: peloton });

  it('runs a full stage headless and yields a complete ranking', () => {
    expect(race.riders).toHaveLength(26);
    expect(isRaceOver(race)).toBe(true);
    expect(ranking.map((entry) => entry.position)).toEqual(race.riders.map((_, i) => i + 1));
    expect(new Set(ranking.map((entry) => entry.riderId)).size).toBe(race.riders.length);
    for (let i = 1; i < ranking.length; i++) {
      expect(ranking[i]!.finishTime!).toBeGreaterThanOrEqual(ranking[i - 1]!.finishTime!);
    }
  });

  it('drives the player rider with the AI', () => {
    expect(getRider(race, 'player').finishTime).not.toBeNull();
  });

  it('is won at a believable speed, with the peloton finishing together', () => {
    const first = ranking[0]!.finishTime!;
    const last = ranking[ranking.length - 1]!.finishTime!;
    const kmh = (race.stageLength / first) * 3.6;
    expect(kmh).toBeGreaterThan(36);
    expect(kmh).toBeLessThan(48);
    expect(last - first).toBeLessThan(30);
  });

  it('gives the same ranking for the same seed', () => {
    const again = simulateRace({
      seed: 11,
      riders: createPeloton({ seed: 11, playerId: 'player' }),
    });
    expect(again.ranking).toEqual(ranking);
  });

  it('does not depend on the order riders are listed in', () => {
    const reversed = simulateRace({ seed: 11, riders: [...peloton].reverse() });
    expect(reversed.ranking).toEqual(ranking);
  });
});

describe('AI peloton', () => {
  it('holds together mid-stage with most riders in the draft', () => {
    const race = createRace({ seed: 4, riders: createPeloton({ seed: 4 }) });
    runFor(race, 300);
    const distances = race.riders.map((rider) => rider.distance);
    expect(Math.max(...distances) - Math.min(...distances)).toBeLessThan(30);
    const sheltered = race.riders.filter((rider) => rider.draft > 0.15).length;
    expect(sheltered).toBeGreaterThan(race.riders.length / 2);
  });

  it('only sprinters attack, and they launch inside the last 300 m', () => {
    const race = createRace({ seed: 8, riders: createPeloton({ seed: 8, sprinters: 3 }) });
    const launchedAt = new Map<string, number>();
    while (!isRaceOver(race)) {
      stepRace(race);
      for (const rider of race.riders) {
        if (rider.command.attacking && !launchedAt.has(rider.id) && rider.finishTime === null) {
          launchedAt.set(rider.id, race.stageLength - rider.distance);
        }
      }
    }
    const sprinters = race.riders.filter((rider) => rider.ai?.sprinter).map((rider) => rider.id);
    expect([...launchedAt.keys()].sort()).toEqual(sprinters.sort());
    for (const toGo of launchedAt.values()) {
      expect(toGo).toBeLessThanOrEqual(p.aiSprintLaunchMax);
      expect(toGo).toBeGreaterThan(0);
    }
  });

  it('sprinters usually win', () => {
    let wins = 0;
    for (const seed of [1, 2, 3, 4, 5]) {
      const { race, ranking } = simulateRace({ seed, riders: createPeloton({ seed }) });
      if (getRider(race, ranking[0]!.riderId).ai?.sprinter) wins += 1;
    }
    expect(wins).toBeGreaterThanOrEqual(4);
  });
});

describe('finish line and ranking', () => {
  it('times the crossing within the timestep', () => {
    const race = createRace({
      seed: 1,
      stageLength: 100,
      riders: [{ id: 'a', distance: 50, speed: 10 }],
    });
    runFor(race, 6);
    // Coasting slows the rider slightly, so the crossing comes just after 5 s.
    const time = getRider(race, 'a').finishTime!;
    expect(time).toBeGreaterThan(5);
    expect(time).toBeLessThan(5.5);
    expect((time * 60) % 1).not.toBeCloseTo(0, 5);
  });

  it('ranks finishers by time, then riders still racing, furthest first', () => {
    const race = createRace({
      seed: 1,
      stageLength: 100,
      riders: [
        { id: 'slow', distance: 10, speed: 5 },
        { id: 'fast', distance: 90, speed: 12 },
        { id: 'mid', distance: 40, speed: 5, lateral: 2 },
        { id: 'quick', distance: 95, speed: 8, lateral: -2 },
      ],
    });
    runFor(race, 1);
    expect(getRanking(race)).toEqual([
      { position: 1, riderId: 'quick', finishTime: expect.any(Number) },
      { position: 2, riderId: 'fast', finishTime: expect.any(Number) },
      { position: 3, riderId: 'mid', finishTime: null },
      { position: 4, riderId: 'slow', finishTime: null },
    ]);
  });

  it('a finished rider eases off and ignores commands', () => {
    const race = createRace({
      seed: 1,
      stageLength: 50,
      riders: [{ id: 'a', distance: 45, speed: 12 }],
    });
    setCommand(race, 'a', { effort: 1, attacking: true });
    runFor(race, 5);
    const rider = getRider(race, 'a');
    expect(rider.finishTime).not.toBeNull();
    expect(rider.power).toBeCloseTo(p.cooldownPowerRatio * rider.profile.thresholdPower);
  });
});
