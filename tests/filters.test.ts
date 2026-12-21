import { describe, expect, it } from 'vitest';
import { filterMistakes, NO_FILTERS, sortNewestFirst, topicOptions, totalMarks } from '../src/logic/filters';
import type { Mistake } from '../src/types';

// A small helper that fills in the fields a test doesn't care about.
function mistake(overrides: Partial<Mistake>): Mistake {
  return {
    id: 'x',
    level: 'A-Level',
    subject: 'maths',
    paper: 'Paper 1',
    topic: 'Integration',
    questionRef: 'Q1',
    marksLost: 2,
    errorType: 'careless',
    date: '2026-12-01',
    ...overrides,
  };
}

const MISTAKES: Mistake[] = [
  mistake({ id: 'a', subject: 'maths', topic: 'Integration', errorType: 'careless', date: '2026-12-01' }),
  mistake({ id: 'b', subject: 'maths', topic: 'integration', errorType: 'forgot', date: '2026-12-05' }),
  mistake({ id: 'c', subject: 'physics', topic: 'Circuits', errorType: 'careless', date: '2026-12-05' }),
  mistake({ id: 'd', subject: 'further-maths', topic: 'Integration', errorType: 'time', date: '2026-11-20' }),
];

const ids = (list: Mistake[]) => list.map((m) => m.id);

describe('filterMistakes', () => {
  it('returns everything when no filter is set', () => {
    expect(ids(filterMistakes(MISTAKES, NO_FILTERS))).toEqual(['a', 'b', 'c', 'd']);
  });

  it('filters by subject', () => {
    expect(ids(filterMistakes(MISTAKES, { ...NO_FILTERS, subject: 'maths' }))).toEqual(['a', 'b']);
  });

  it('matches topics ignoring upper/lower case', () => {
    expect(ids(filterMistakes(MISTAKES, { ...NO_FILTERS, topic: 'integration' }))).toEqual(['a', 'b', 'd']);
  });

  it('combines filters', () => {
    const filters = { subject: 'maths', topic: 'integration', errorType: 'careless' } as const;
    expect(ids(filterMistakes(MISTAKES, filters))).toEqual(['a']);
  });

  it('can return nothing', () => {
    expect(filterMistakes(MISTAKES, { ...NO_FILTERS, errorType: 'misunderstood' })).toEqual([]);
  });
});

describe('sortNewestFirst', () => {
  it('puts the newest date first, and the later-logged one first on the same day', () => {
    expect(ids(sortNewestFirst(MISTAKES))).toEqual(['c', 'b', 'a', 'd']);
  });

  it('does not change the original list', () => {
    sortNewestFirst(MISTAKES);
    expect(ids(MISTAKES)).toEqual(['a', 'b', 'c', 'd']);
  });
});

describe('topicOptions', () => {
  it('lists each topic once, sorted, for one subject', () => {
    expect(topicOptions(MISTAKES, 'maths')).toHaveLength(1);
    expect(topicOptions(MISTAKES, '').map((t) => t.value)).toEqual(['circuits', 'integration']);
  });
});

describe('totalMarks', () => {
  it('adds up marks lost', () => {
    expect(totalMarks(MISTAKES)).toBe(8);
    expect(totalMarks([])).toBe(0);
  });
});
