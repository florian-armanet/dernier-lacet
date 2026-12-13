import { describe, expect, it } from 'vitest';
import { DEFAULT_PARAMS, draftFor, wheelDraft } from '../src/engine';

const p = DEFAULT_PARAMS;
const ahead = { distance: 100, lateral: 0 };
/** Position whose front wheel is `gap` m behind the rear wheel ahead. */
const behind = (gap: number, lateral = 0) => ({ distance: 100 - p.bikeLength - gap, lateral });

describe('draft', () => {
  it('is strongest about 0.5 m behind a wheel', () => {
    expect(wheelDraft(behind(0.5), ahead, p)).toBeCloseTo(p.draftPeak);
    expect(wheelDraft(behind(1.5), ahead, p)).toBeLessThan(p.draftPeak);
  });

  it('fades out by 3 m', () => {
    expect(wheelDraft(behind(2.9), ahead, p)).toBeGreaterThan(0);
    expect(wheelDraft(behind(3), ahead, p)).toBe(0);
  });

  it('fades with lateral offset', () => {
    const inLine = wheelDraft(behind(0.5), ahead, p);
    const offset = wheelDraft(behind(0.5, 0.4), ahead, p);
    expect(offset).toBeLessThan(inLine);
    expect(offset).toBeGreaterThan(0);
    expect(wheelDraft(behind(0.5, 1), ahead, p)).toBe(0);
  });

  it('gives nothing to the rider in front or alongside', () => {
    expect(wheelDraft(ahead, behind(0.5), p)).toBe(0);
    expect(wheelDraft({ distance: 100, lateral: 0.6 }, ahead, p)).toBe(0);
  });

  it('stacks from several riders up to a cap', () => {
    const rider = behind(0.5);
    const single = draftFor(rider, [ahead], p);
    const two = draftFor(rider, [ahead, { distance: 100.5, lateral: 0.3 }], p);
    expect(two).toBeGreaterThan(single);

    const crowd = Array.from({ length: 10 }, (_, i) => ({ distance: 100 + i * 0.1, lateral: 0 }));
    expect(draftFor(rider, crowd, p)).toBe(p.draftCap);
  });
});
