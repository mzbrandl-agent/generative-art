import { describe, it, expect } from 'vitest';
import { defineSketch } from './types';
import type { ParamDef, VisibleWhen } from './types';

describe('types', () => {
  describe('visibleWhen', () => {
    it('allows params without visibleWhen', () => {
      const param: ParamDef = { type: 'number', value: 1, min: 0, max: 10 };
      expect(param.visibleWhen).toBeUndefined();
    });

    it('allows params with visibleWhen', () => {
      const param: ParamDef = {
        type: 'number',
        value: 4,
        min: 1,
        max: 8,
        visibleWhen: { param: 'noiseType', value: 'fbm' },
      };
      expect(param.visibleWhen).toEqual({ param: 'noiseType', value: 'fbm' });
    });

    it('supports string, number, and boolean values in visibleWhen', () => {
      const stringCondition: VisibleWhen = { param: 'mode', value: 'turbo' };
      const numberCondition: VisibleWhen = { param: 'level', value: 3 };
      const booleanCondition: VisibleWhen = { param: 'enabled', value: true };

      expect(stringCondition.value).toBe('turbo');
      expect(numberCondition.value).toBe(3);
      expect(booleanCondition.value).toBe(true);
    });
  });

  describe('defineSketch', () => {
    it('accepts a sketch with visibleWhen params', () => {
      const sketch = defineSketch({
        name: 'Test',
        params: {
          mode: { type: 'select', value: 'a', options: ['a', 'b'] },
          detail: {
            type: 'number',
            value: 1,
            min: 0,
            max: 10,
            visibleWhen: { param: 'mode', value: 'b' },
          },
        },
        setup() {},
        draw() {},
      });

      expect(sketch.name).toBe('Test');
      expect(sketch.params.detail.visibleWhen).toEqual({ param: 'mode', value: 'b' });
    });
  });
});
