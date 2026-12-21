import type { ErrorType, Mistake, Subject } from '../types';

// Pure functions for the Mistakes list: no page, no storage, so they're easy to test.

/** An empty string means "any". */
export interface Filters {
  subject: Subject | '';
  topic: string; // stored in lower case, so "Integration" and "integration" match
  errorType: ErrorType | '';
}

export const NO_FILTERS: Filters = { subject: '', topic: '', errorType: '' };

/** Keeps only the mistakes that match every filter that is set. */
export function filterMistakes(mistakes: Mistake[], filters: Filters): Mistake[] {
  return mistakes.filter(
    (m) =>
      (filters.subject === '' || m.subject === filters.subject) &&
      (filters.topic === '' || m.topic.toLowerCase() === filters.topic) &&
      (filters.errorType === '' || m.errorType === filters.errorType),
  );
}

/**
 * Newest date first. For mistakes on the same day, the one logged last
 * comes first (later in the saved list = logged later).
 */
export function sortNewestFirst(mistakes: Mistake[]): Mistake[] {
  return mistakes
    .map((mistake, index) => ({ mistake, index }))
    .sort((a, b) => b.mistake.date.localeCompare(a.mistake.date) || b.index - a.index)
    .map((entry) => entry.mistake);
}

/**
 * The topics to offer in the topic filter: one per topic (ignoring case),
 * only for the chosen subject if there is one, sorted A to Z.
 * `value` is lower case (for matching), `label` is how the user typed it.
 */
export function topicOptions(mistakes: Mistake[], subject: Subject | ''): { value: string; label: string }[] {
  const topics = new Map<string, string>();
  for (const m of mistakes) {
    if (subject === '' || m.subject === subject) topics.set(m.topic.toLowerCase(), m.topic);
  }
  return [...topics.entries()]
    .map(([value, label]) => ({ value, label }))
    .sort((a, b) => a.label.localeCompare(b.label));
}

/** Total marks lost across a list of mistakes. */
export function totalMarks(mistakes: Mistake[]): number {
  return mistakes.reduce((sum, m) => sum + m.marksLost, 0);
}
