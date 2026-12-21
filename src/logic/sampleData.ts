import type { ErrorType, Level, MistakeInput, Subject } from '../types';
import { addDays } from './dates';

// Clearly fake demo entries, so people can try the app without logging
// anything first. All of them are made up: no real exam questions.
// Dates are counted back from today, so the charts always look recent.

type SampleRow = [daysAgo: number, level: Level, subject: Subject, topic: string, marksLost: number, errorType: ErrorType];

const ROWS: SampleRow[] = [
  [0, 'A-Level', 'maths', 'Integration', 4, 'misunderstood'], // today, so "this week" is never empty
  [1, 'A-Level', 'maths', 'Integration', 2, 'careless'],
  [3, 'A-Level', 'maths', 'Trigonometry', 3, 'forgot'],
  [5, 'A-Level', 'physics', 'Circuits', 2, 'careless'],
  [8, 'A-Level', 'maths', 'Integration', 5, 'misunderstood'],
  [9, 'A-Level', 'further-maths', 'Complex numbers', 3, 'forgot'],
  [12, 'A-Level', 'physics', 'Momentum', 2, 'careless'],
  [15, 'A-Level', 'computer-science', 'Algorithms', 4, 'time'],
  [16, 'A-Level', 'maths', 'Differentiation', 2, 'careless'],
  [20, 'IGCSE', 'physics', 'Circuits', 3, 'misunderstood'],
  [22, 'A-Level', 'maths', 'Trigonometry', 2, 'careless'],
  [27, 'A-Level', 'computer-science', 'Algorithms', 3, 'time'],
  [30, 'A-Level', 'further-maths', 'Complex numbers', 2, 'careless'],
  [34, 'A-Level', 'maths', 'Integration', 3, 'careless'],
  [38, 'A-Level', 'physics', 'Momentum', 4, 'forgot'],
  [41, 'A-Level', 'maths', 'Differentiation', 1, 'careless'],
];

/** Builds the sample mistakes, oldest first (the order they'd have been logged). */
export function makeSampleMistakes(today: string): MistakeInput[] {
  return ROWS.map(([daysAgo, level, subject, topic, marksLost, errorType], i) => ({
    level,
    subject,
    paper: `Sample paper ${(i % 4) + 1}`,
    topic,
    questionRef: `Demo Q${(i % 9) + 1}`,
    marksLost,
    errorType,
    note: 'Sample entry (not real data)',
    date: addDays(today, -daysAgo),
  })).reverse();
}
