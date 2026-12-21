import { describe, expect, it } from 'vitest';
import { errorTypeCounts, mistakesPerWeek, mostCommonErrorType, weakestTopics, weekStart } from '../src/logic/stats';
import type { Mistake } from '../src/types';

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

describe('weakestTopics', () => {
  it('ranks topics by total marks lost', () => {
    const result = weakestTopics([
      mistake({ topic: 'Integration', marksLost: 3 }),
      mistake({ topic: 'Vectors', marksLost: 5 }),
      mistake({ topic: 'integration', marksLost: 4 }), // same topic, different case
    ]);
    expect(result.map((t) => [t.topic, t.marksLost, t.count])).toEqual([
      ['Integration', 7, 2],
      ['Vectors', 5, 1],
    ]);
  });

  it('keeps the same topic name in two subjects apart', () => {
    const result = weakestTopics([
      mistake({ subject: 'maths', topic: 'Vectors' }),
      mistake({ subject: 'further-maths', topic: 'Vectors' }),
    ]);
    expect(result).toHaveLength(2);
  });

  it('breaks ties by number of mistakes, then A to Z', () => {
    const result = weakestTopics([
      mistake({ topic: 'Waves', marksLost: 4 }),
      mistake({ topic: 'Circuits', marksLost: 2 }),
      mistake({ topic: 'Circuits', marksLost: 2 }),
      mistake({ topic: 'Atoms', marksLost: 4 }),
    ]);
    expect(result.map((t) => t.topic)).toEqual(['Circuits', 'Atoms', 'Waves']);
  });

  it('returns at most `limit` topics, and nothing for no data', () => {
    const many = ['A', 'B', 'C', 'D', 'E', 'F', 'G'].map((topic) => mistake({ topic }));
    expect(weakestTopics(many)).toHaveLength(5);
    expect(weakestTopics(many, 3)).toHaveLength(3);
    expect(weakestTopics([])).toEqual([]);
  });
});

describe('error types', () => {
  const mistakes = [
    mistake({ errorType: 'careless', marksLost: 1 }),
    mistake({ errorType: 'careless', marksLost: 1 }),
    mistake({ errorType: 'forgot', marksLost: 5 }),
    mistake({ errorType: 'forgot', marksLost: 1 }),
    mistake({ errorType: 'time', marksLost: 3 }),
  ];

  it('counts every type in a fixed order, including zeros', () => {
    expect(errorTypeCounts(mistakes).map((s) => [s.errorType, s.count])).toEqual([
      ['careless', 2],
      ['forgot', 2],
      ['misunderstood', 0],
      ['time', 1],
    ]);
  });

  it('finds the most common type, breaking ties by marks lost', () => {
    expect(mostCommonErrorType(mistakes)?.errorType).toBe('forgot'); // 2 each, but forgot lost 6 marks
  });

  it('returns null when there are no mistakes', () => {
    expect(mostCommonErrorType([])).toBeNull();
  });
});

describe('weekStart', () => {
  it('returns the Monday of the week', () => {
    expect(weekStart('2026-12-21')).toBe('2026-12-21'); // a Monday
    expect(weekStart('2026-12-23')).toBe('2026-12-21'); // Wednesday
    expect(weekStart('2026-12-27')).toBe('2026-12-21'); // Sunday belongs to the week before
    expect(weekStart('2027-01-02')).toBe('2026-12-28'); // across the new year
  });
});

describe('mistakesPerWeek', () => {
  const today = '2026-12-23'; // Wednesday; this week starts Monday 21 Dec

  it('returns the last N weeks oldest first, with empty weeks as 0', () => {
    const weeks = mistakesPerWeek([], today, 3);
    expect(weeks).toEqual([
      { weekStart: '2026-12-07', count: 0, marksLost: 0 },
      { weekStart: '2026-12-14', count: 0, marksLost: 0 },
      { weekStart: '2026-12-21', count: 0, marksLost: 0 },
    ]);
  });

  it('puts each mistake in the right week and ignores older ones', () => {
    const weeks = mistakesPerWeek(
      [
        mistake({ date: '2026-12-21', marksLost: 2 }), // this week (Monday)
        mistake({ date: '2026-12-23', marksLost: 3 }), // this week (today)
        mistake({ date: '2026-12-20', marksLost: 1 }), // last week (Sunday)
        mistake({ date: '2026-11-01', marksLost: 9 }), // too old for 3 weeks
      ],
      today,
      3,
    );
    expect(weeks.map((w) => [w.count, w.marksLost])).toEqual([
      [0, 0],
      [1, 1],
      [2, 5],
    ]);
  });
});
