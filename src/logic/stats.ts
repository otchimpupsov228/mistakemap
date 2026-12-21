import { ERROR_TYPES } from '../options';
import type { ErrorType, Mistake, Subject } from '../types';
import { addDays } from './dates';

// Pure functions that turn the list of mistakes into dashboard numbers.
// No page, no storage, no charts: just data in, numbers out. That's what
// makes them easy to test.

export interface TopicStat {
  subject: Subject;
  topic: string; // as the user typed it
  marksLost: number;
  count: number;
}

/**
 * Topics ranked from weakest (most marks lost) to strongest.
 * The same topic name in two subjects (e.g. "Vectors" in Maths and Further Maths)
 * counts as two different topics. Upper/lower case is ignored.
 * Ties: more mistakes first, then A to Z.
 */
export function weakestTopics(mistakes: Mistake[], limit = 5): TopicStat[] {
  const byTopic = new Map<string, TopicStat>();
  for (const m of mistakes) {
    const key = `${m.subject}|${m.topic.toLowerCase()}`;
    const stat = byTopic.get(key) ?? { subject: m.subject, topic: m.topic, marksLost: 0, count: 0 };
    stat.marksLost += m.marksLost;
    stat.count += 1;
    byTopic.set(key, stat);
  }
  return [...byTopic.values()]
    .sort((a, b) => b.marksLost - a.marksLost || b.count - a.count || a.topic.localeCompare(b.topic))
    .slice(0, limit);
}

export interface ErrorTypeStat {
  errorType: ErrorType;
  count: number;
  marksLost: number;
}

/** How many mistakes of each type, always in the same fixed order (zeros included). */
export function errorTypeCounts(mistakes: Mistake[]): ErrorTypeStat[] {
  return ERROR_TYPES.map((errorType) => {
    const ofType = mistakes.filter((m) => m.errorType === errorType);
    return {
      errorType,
      count: ofType.length,
      marksLost: ofType.reduce((sum, m) => sum + m.marksLost, 0),
    };
  });
}

/**
 * The most common type of mistake, by number of mistakes.
 * Ties go to the type that lost more marks. Returns null when there are no mistakes.
 */
export function mostCommonErrorType(mistakes: Mistake[]): ErrorTypeStat | null {
  const ranked = errorTypeCounts(mistakes)
    .filter((stat) => stat.count > 0)
    .sort((a, b) => b.count - a.count || b.marksLost - a.marksLost);
  return ranked[0] ?? null;
}

/** The Monday of the week a date falls in (weeks run Monday to Sunday). */
export function weekStart(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  const dayOfWeek = new Date(year, month - 1, day).getDay(); // 0 = Sunday, 1 = Monday ...
  const daysSinceMonday = (dayOfWeek + 6) % 7; // Monday -> 0, Sunday -> 6
  return addDays(isoDate, -daysSinceMonday);
}

export interface WeekStat {
  weekStart: string; // the Monday, "YYYY-MM-DD"
  count: number;
  marksLost: number;
}

/**
 * Mistakes in each of the last `weeks` weeks, oldest first, ending with this week.
 * Weeks with no mistakes are included as 0, so the chart has no gaps.
 */
export function mistakesPerWeek(mistakes: Mistake[], today: string, weeks = 8): WeekStat[] {
  const thisWeek = weekStart(today);
  const result: WeekStat[] = [];
  for (let i = weeks - 1; i >= 0; i--) {
    result.push({ weekStart: addDays(thisWeek, -7 * i), count: 0, marksLost: 0 });
  }

  for (const m of mistakes) {
    const week = result.find((w) => w.weekStart === weekStart(m.date));
    if (week) {
      week.count += 1;
      week.marksLost += m.marksLost;
    }
  }
  return result;
}
