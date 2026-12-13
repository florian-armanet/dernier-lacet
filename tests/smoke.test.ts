import { describe, expect, it } from 'vitest';
import { ENGINE_VERSION } from '../src/engine';

describe('engine module', () => {
  it('loads without any rendering dependency', () => {
    expect(ENGINE_VERSION).toBeTypeOf('string');
  });
});
