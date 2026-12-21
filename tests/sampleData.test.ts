import { describe, expect, it } from 'vitest';
import { makeSampleMistakes } from '../src/logic/sampleData';
import { validateMistake } from '../src/logic/validation';

const TODAY = '2026-12-21';

describe('makeSampleMistakes', () => {
  const samples = makeSampleMistakes(TODAY);

  it('makes entries that all pass the normal validation rules', () => {
    for (const sample of samples) {
      expect(validateMistake(sample, TODAY).ok).toBe(true);
    }
  });

  it('labels every entry as sample data', () => {
    for (const sample of samples) {
      expect(sample.paper).toMatch(/^Sample paper/);
      expect(sample.note).toMatch(/sample/i);
    }
  });

  it('never puts a date in the future, even across a month boundary', () => {
    for (const sample of makeSampleMistakes('2027-01-01')) {
      expect(sample.date <= '2027-01-01').toBe(true);
    }
  });
});
