import { ERROR_TYPES, LEVELS, MAX_LENGTHS, MAX_MARKS_LOST, SUBJECTS } from '../options';
import type { ErrorType, Level, MistakeInput, Subject } from '../types';
import { isValidISODate } from './dates';

// One set of rules for a mistake, used in two places:
//   1. the Log form, before saving
//   2. the JSON import, so a hand-edited or broken file can't sneak in bad data
// The input is `unknown` because imported JSON could contain anything.

export type FieldErrors = Partial<Record<keyof MistakeInput, string>>;

export type ValidationResult =
  | { ok: true; value: MistakeInput }
  | { ok: false; errors: FieldErrors };

/**
 * Checks a possible mistake and returns either a clean copy (trimmed text)
 * or a message for each field that is wrong.
 * `today` is passed in ("YYYY-MM-DD") so tests can pick any date.
 */
export function validateMistake(raw: unknown, today: string): ValidationResult {
  const data = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  const errors: FieldErrors = {};

  if (!LEVELS.includes(data.level as Level)) {
    errors.level = 'Choose IGCSE or A-Level.';
  }
  if (!SUBJECTS.includes(data.subject as Subject)) {
    errors.subject = 'Choose a subject.';
  }
  if (!ERROR_TYPES.includes(data.errorType as ErrorType)) {
    errors.errorType = 'Choose what kind of mistake it was.';
  }

  const paper = checkText(data.paper, 'paper', true, errors);
  const topic = checkText(data.topic, 'topic', true, errors);
  const questionRef = checkText(data.questionRef, 'questionRef', true, errors);
  const note = checkText(data.note, 'note', false, errors);

  // Marks lost: must be a number (not the text "3"), whole, and above 0.
  const marks = data.marksLost;
  if (typeof marks !== 'number' || !Number.isInteger(marks) || marks < 1) {
    errors.marksLost = 'Marks lost must be a whole number above 0.';
  } else if (marks > MAX_MARKS_LOST) {
    errors.marksLost = `Marks lost can't be more than ${MAX_MARKS_LOST}.`;
  }

  // Date: a real "YYYY-MM-DD" date that isn't in the future.
  const date = data.date;
  if (typeof date !== 'string' || !isValidISODate(date)) {
    errors.date = 'Enter a valid date.';
  } else if (date > today) {
    errors.date = "The date can't be in the future.";
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  const value: MistakeInput = {
    level: data.level as Level,
    subject: data.subject as Subject,
    paper,
    topic,
    questionRef,
    marksLost: marks as number,
    errorType: data.errorType as ErrorType,
    date: date as string,
  };
  if (note) value.note = note; // leave the key out when there's no note
  return { ok: true, value };
}

const FIELD_NAMES: Record<keyof typeof MAX_LENGTHS, string> = {
  paper: 'Paper',
  topic: 'Topic',
  questionRef: 'Question',
  note: 'Note',
};

/** Trims a text field and checks it is present (if required) and not too long. */
function checkText(
  value: unknown,
  field: keyof typeof MAX_LENGTHS,
  required: boolean,
  errors: FieldErrors,
): string {
  // A missing optional field is fine; anything else must be text.
  if (value === undefined && !required) return '';
  if (typeof value !== 'string') {
    errors[field] = required ? `${FIELD_NAMES[field]} is required.` : `${FIELD_NAMES[field]} must be text.`;
    return '';
  }
  const text = value.trim();
  if (required && text === '') {
    errors[field] = `${FIELD_NAMES[field]} is required.`;
  } else if (text.length > MAX_LENGTHS[field]) {
    errors[field] = `${FIELD_NAMES[field]} must be ${MAX_LENGTHS[field]} characters or fewer.`;
  }
  return text;
}
