import { describe, expect, it } from 'vitest';
import { generatePlan, planPreview, planProgress, PREVIEW_MIN_MISTAKES, rankTopics, TIPS } from '../src/logic/plan';
import type { Mistake } from '../src/types';

const TODAY = '2026-12-23'; // a Wednesday; the week starts Monday 21 Dec
const RECENT = '2026-12-20'; // within the last 14 days
const OLD = '2026-11-01'; // more than 14 days ago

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
    date: OLD,
    ...overrides,
  };
}

const topics = (plan: ReturnType<typeof generatePlan>) => plan.items.map((i) => i.topic ?? `(${i.kind})`);

describe('generatePlan', () => {
  it('gives an empty plan when there are no mistakes', () => {
    const plan = generatePlan([], TODAY);
    expect(plan).toEqual({ weekStart: '2026-12-21', items: [] });
  });

  it('picks the 3 topics with the most marks lost', () => {
    const plan = generatePlan(
      [
        mistake({ topic: 'A', marksLost: 1 }),
        mistake({ topic: 'B', marksLost: 5 }),
        mistake({ topic: 'C', marksLost: 3 }),
        mistake({ topic: 'D', marksLost: 4 }),
      ],
      TODAY,
    );
    expect(topics(plan)).toEqual(['B', 'D', 'C']);
  });

  it('counts recent marks double, so a recent problem beats an old one', () => {
    const plan = generatePlan(
      [
        mistake({ topic: 'Old', marksLost: 5, date: OLD }), // score 5
        mistake({ topic: 'Recent', marksLost: 3, date: RECENT }), // score 6
      ],
      TODAY,
    );
    expect(topics(plan)).toEqual(['Recent', 'Old']);
  });

  it('treats a mistake from exactly 13 days ago as recent, and 14 days ago as old', () => {
    const ranked = rankTopics(
      [mistake({ topic: 'A', date: '2026-12-10' }), mistake({ topic: 'B', date: '2026-12-09' })],
      TODAY,
    );
    expect(ranked.map((g) => [g.topic, g.score])).toEqual([
      ['A', 4],
      ['B', 2],
    ]);
  });

  it('gives 20 minutes normally, and 30 when most mistakes were "didn\'t understand"', () => {
    const plan = generatePlan(
      [
        mistake({ topic: 'Hard', errorType: 'misunderstood', marksLost: 5 }),
        mistake({ topic: 'Hard', errorType: 'misunderstood', marksLost: 5 }),
        mistake({ topic: 'Hard', errorType: 'careless', marksLost: 1 }),
        mistake({ topic: 'Easy', errorType: 'careless', marksLost: 3 }),
      ],
      TODAY,
    );
    expect(plan.items.map((i) => [i.topic, i.minutes])).toEqual([
      ['Hard', 30],
      ['Easy', 20],
    ]);
  });

  it('explains why each topic was picked', () => {
    const plan = generatePlan(
      [mistake({ topic: 'A', marksLost: 4, date: RECENT }), mistake({ topic: 'A', marksLost: 2, date: OLD })],
      TODAY,
    );
    expect(plan.items[0].reason).toBe('Lost 6 marks here, 4 in the last 2 weeks.');
  });

  it("gives a tip based on the topic's most common type of mistake", () => {
    const plan = generatePlan([mistake({ errorType: 'forgot' })], TODAY);
    expect(plan.items[0].tip).toBe(TIPS.forgot);
  });

  it('adds timed practice only when "ran out of time" is the most common type', () => {
    const timeHeavy = [
      mistake({ subject: 'physics', topic: 'Waves', errorType: 'time' }),
      mistake({ subject: 'physics', topic: 'Circuits', errorType: 'time' }),
      mistake({ subject: 'maths', topic: 'Vectors', errorType: 'careless' }),
    ];
    const plan = generatePlan(timeHeavy, TODAY);
    const timed = plan.items.filter((i) => i.kind === 'timed');
    expect(timed).toHaveLength(1);
    expect(timed[0].subject).toBe('physics');
    expect(timed[0].minutes).toBe(30);

    const noTimed = generatePlan([mistake({ errorType: 'careless' })], TODAY);
    expect(noTimed.items.some((i) => i.kind === 'timed')).toBe(false);
  });

  it('keeps ticks when the plan is remade in the same week', () => {
    const mistakes = [mistake({ topic: 'A', marksLost: 5 }), mistake({ topic: 'B', marksLost: 3 })];
    const first = generatePlan(mistakes, TODAY);
    first.items[0].done = true; // tick off A

    const remade = generatePlan([...mistakes, mistake({ topic: 'C', marksLost: 1 })], TODAY, first);
    expect(remade.items.map((i) => [i.topic, i.done])).toEqual([
      ['A', true],
      ['B', false],
      ['C', false],
    ]);
  });

  it("doesn't carry ticks over from last week's plan", () => {
    const mistakes = [mistake({ topic: 'A' })];
    const lastWeek = generatePlan(mistakes, '2026-12-16');
    lastWeek.items[0].done = true;
    const thisWeek = generatePlan(mistakes, TODAY, lastWeek);
    expect(thisWeek.items[0].done).toBe(false);
  });

  it('gives the same plan for the same data (no randomness)', () => {
    const mistakes = [mistake({ topic: 'B', marksLost: 2 }), mistake({ topic: 'A', marksLost: 2 })];
    expect(generatePlan(mistakes, TODAY)).toEqual(generatePlan([...mistakes].reverse(), TODAY));
  });
});

describe('planProgress', () => {
  it('counts items and minutes done', () => {
    const plan = generatePlan([mistake({ topic: 'A', marksLost: 3 }), mistake({ topic: 'B' })], TODAY);
    plan.items[0].done = true;
    expect(planProgress(plan)).toEqual({ done: 1, total: 2, minutesDone: 20, minutesTotal: 40 });
  });
});

describe('planPreview', () => {
  it('shows nothing with fewer than 3 mistakes', () => {
    expect(PREVIEW_MIN_MISTAKES).toBe(3);
    expect(planPreview([])).toBeNull();
    expect(planPreview([mistake({ id: 'a' }), mistake({ id: 'b' })])).toBeNull();
  });

  it('names the count and the weakest topic (most marks lost) once there are 3', () => {
    const mistakes = [
      mistake({ id: 'a', topic: 'Integration', marksLost: 2 }),
      mistake({ id: 'b', subject: 'physics', topic: 'Momentum', marksLost: 5 }),
      mistake({ id: 'c', topic: 'Integration', marksLost: 1 }),
    ];
    expect(planPreview(mistakes)).toBe('Based on your 3 mistakes, your weakest topic is Momentum (Physics).');
  });

  it('counts every mistake, including sample ones', () => {
    const mistakes = [
      mistake({ id: 'a', isSample: true }),
      mistake({ id: 'b', isSample: true }),
      mistake({ id: 'c', isSample: true, topic: 'Vectors', marksLost: 9 }),
      mistake({ id: 'd' }),
    ];
    expect(planPreview(mistakes)).toBe('Based on your 4 mistakes, your weakest topic is Vectors (Maths).');
  });
});
