import type { ErrorType, Level, Subject } from './types';

// The allowed values for each choice, with the label shown to the user.
// Keeping them in one place means the form, the filters and the
// validation all use the same lists.

export const LEVELS: Level[] = ['IGCSE', 'A-Level'];

export const SUBJECT_LABELS: Record<Subject, string> = {
  maths: 'Maths',
  'further-maths': 'Further Maths',
  physics: 'Physics',
  'computer-science': 'Computer Science',
};

export const ERROR_TYPE_LABELS: Record<ErrorType, string> = {
  careless: 'Careless slip',
  forgot: 'Forgot formula or fact',
  misunderstood: "Didn't understand",
  time: 'Ran out of time',
};

/** A short hint under each error type, so users pick consistently. */
export const ERROR_TYPE_HINTS: Record<ErrorType, string> = {
  careless: 'I knew how, but made a slip (sign, arithmetic, misread).',
  forgot: "I couldn't remember a formula, definition or fact.",
  misunderstood: "I didn't know how to do it.",
  time: "I didn't get to it, or rushed it.",
};

export const SUBJECTS = Object.keys(SUBJECT_LABELS) as Subject[];
export const ERROR_TYPES = Object.keys(ERROR_TYPE_LABELS) as ErrorType[];

/** Maximum lengths for the text fields (keeps entries short, as intended). */
export const MAX_LENGTHS = {
  paper: 60,
  topic: 40,
  questionRef: 80,
  note: 140,
} as const;

/** A sanity limit to catch typos like 300 instead of 3. */
export const MAX_MARKS_LOST = 100;
