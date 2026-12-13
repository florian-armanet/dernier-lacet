import { describe, expect, it } from 'vitest';
import { DEFAULT_PARAMS, isBonking } from '../src/engine';
import { createEnergy, takeGel, updateEnergy } from '../src/engine/energy';

const p = DEFAULT_PARAMS;
const dt = 1 / 60;
function ride(energy: ReturnType<typeof createEnergy>, powerRatio: number, seconds: number) {
  for (let i = 0; i < Math.round(seconds / dt); i++) updateEnergy(energy, powerRatio, p, dt);
}

describe('gauges', () => {
  it('endurance drains above its threshold and refills very slowly below it', () => {
    const energy = createEnergy(p);
    ride(energy, 1, 60);
    const drained = energy.endurance;
    expect(drained).toBeLessThan(1);
    ride(energy, 0.5, 60);
    expect(energy.endurance).toBeGreaterThan(drained);
    expect(energy.endurance - drained).toBeLessThan((1 - drained) / 2);
  });

  it('attack gauge only drains well above threshold, and fast', () => {
    const energy = createEnergy(p);
    ride(energy, 1.1, 30);
    expect(energy.attack).toBe(1);
    ride(energy, 2.5, 10);
    expect(energy.attack).toBeLessThan(0.6);
  });

  it('attack gauge refills during recovery', () => {
    const energy = createEnergy(p);
    ride(energy, 2.5, 10);
    const drained = energy.attack;
    ride(energy, 0.6, 20);
    expect(energy.attack).toBeGreaterThan(drained);
  });
});

describe('gels', () => {
  it('refill one gauge after a delay', () => {
    const energy = createEnergy(p);
    energy.endurance = 0.2;
    expect(takeGel(energy, 'endurance', p)).toBe(true);
    ride(energy, 0.75, p.gelDelay - 1);
    const beforeDelay = energy.endurance;
    expect(beforeDelay).toBeLessThan(0.21);
    ride(energy, 0.75, 2);
    expect(energy.endurance - beforeDelay).toBeGreaterThan(p.enduranceGelAmount);
    expect(energy.attack).toBe(1);
  });

  it('are limited in number', () => {
    const energy = createEnergy(p);
    for (let i = 0; i < p.gelsPerGauge; i++) expect(takeGel(energy, 'attack', p)).toBe(true);
    expect(takeGel(energy, 'attack', p)).toBe(false);
    expect(takeGel(energy, 'endurance', p)).toBe(true);
  });
});

describe('bonk', () => {
  it('does not happen while one gauge has something left', () => {
    const energy = createEnergy(p);
    energy.attack = 0;
    ride(energy, 1.15, 5);
    expect(isBonking(energy)).toBe(false);
  });

  it('happens when both gauges are empty, then wears off', () => {
    const energy = createEnergy(p);
    energy.endurance = 0.01;
    energy.attack = 0.01;
    ride(energy, 2, 5);
    expect(isBonking(energy)).toBe(true);
    ride(energy, 0.3, p.bonkDuration + 1);
    expect(isBonking(energy)).toBe(false);
  });

  it('is reached through the attack gauge once endurance is empty', () => {
    const energy = createEnergy(p);
    energy.endurance = 0;
    ride(energy, 1.1, 1);
    expect(energy.attack).toBeLessThan(1);
  });
});
