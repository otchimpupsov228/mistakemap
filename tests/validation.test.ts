import { describe, expect, it } from 'vitest';
import { daysBetween, isValidISODate, todayISO } from '../src/logic/dates';
import { validateMistake } from '../src/logic/validation';

const TODAY = '2026-12-21';

// A valid mistake that each test changes one thing about.
function validInput(): Record<string, unknown> {
  return {
    level: 'A-Level',
    subject: 'maths',
    paper: 'June 2023 Paper 2',
    topic: 'Integration',
    questionRef: 'Q5, integration by parts',
    marksLost: 3,
    errorType: 'careless',
    note: 'Dropped a minus sign',
    date: '2026-12-20',
  };
}

describe('validateMistake', () => {
  it('accepts a valid mistake', () => {
    const result = validateMistake(validInput(), TODAY);
    expect(result.ok).toBe(true);
  });

  it('trims spaces from text fields', () => {
    const result = validateMistake({ ...validInput(), topic: '  Integration  ' }, TODAY);
    expect(result.ok && result.value.topic).toBe('Integration');
  });

  it('leaves out an empty or missing note', () => {
    const empty = validateMistake({ ...validInput(), note: '   ' }, TODAY);
    expect(empty.ok && 'note' in empty.value).toBe(false);

    const { note: _removed, ...withoutNote } = validInput();
    expect(validateMistake(withoutNote, TODAY).ok).toBe(true);
  });

  describe('marks lost', () => {
    it.each([0, -1, 2.5, NaN, Infinity])('rejects %s', (marksLost) => {
      const result = validateMistake({ ...validInput(), marksLost }, TODAY);
      expect(result.ok).toBe(false);
      expect(!result.ok && result.errors.marksLost).toBeTruthy();
    });

    it('rejects text like "3" (imports must use real numbers)', () => {
      const result = validateMistake({ ...validInput(), marksLost: '3' }, TODAY);
      expect(!result.ok && result.errors.marksLost).toBeTruthy();
    });

    it('rejects a missing value', () => {
      const { marksLost: _removed, ...input } = validInput();
      expect(validateMistake(input, TODAY).ok).toBe(false);
    });

    it('accepts 1 and the maximum of 100, but not 101', () => {
      expect(validateMistake({ ...validInput(), marksLost: 1 }, TODAY).ok).toBe(true);
      expect(validateMistake({ ...validInput(), marksLost: 100 }, TODAY).ok).toBe(true);
      expect(validateMistake({ ...validInput(), marksLost: 101 }, TODAY).ok).toBe(false);
    });
  });

  describe('date', () => {
    it('accepts today', () => {
      expect(validateMistake({ ...validInput(), date: TODAY }, TODAY).ok).toBe(true);
    });

    it('rejects tomorrow', () => {
      const result = validateMistake({ ...validInput(), date: '2026-12-22' }, TODAY);
      expect(!result.ok && result.errors.date).toBe("The date can't be in the future.");
    });

    it.each(['2026-02-30', '21/12/2026', '2026-1-5', '', 20261220])('rejects %s', (date) => {
      const result = validateMistake({ ...validInput(), date }, TODAY);
      expect(!result.ok && result.errors.date).toBe('Enter a valid date.');
    });
  });

  it('rejects unknown choices', () => {
    const result = validateMistake(
      { ...validInput(), level: 'GCSE', subject: 'chemistry', errorType: 'bad luck' },
      TODAY,
    );
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(Object.keys(result.errors).sort()).toEqual(['errorType', 'level', 'subject']);
    }
  });

  it('requires paper, topic and question', () => {
    const result = validateMistake({ ...validInput(), paper: '', topic: ' ', questionRef: undefined }, TODAY);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(Object.keys(result.errors).sort()).toEqual(['paper', 'questionRef', 'topic']);
    }
  });

  it('rejects text that is too long', () => {
    const result = validateMistake({ ...validInput(), note: 'x'.repeat(141) }, TODAY);
    expect(!result.ok && result.errors.note).toBeTruthy();
  });

  it('rejects things that are not objects at all', () => {
    expect(validateMistake(null, TODAY).ok).toBe(false);
    expect(validateMistake('hello', TODAY).ok).toBe(false);
  });
});

describe('dates', () => {
  it('formats today in local time with leading zeros', () => {
    expect(todayISO(new Date(2027, 0, 5, 23, 30))).toBe('2027-01-05');
  });

  it('knows which dates are real', () => {
    expect(isValidISODate('2028-02-29')).toBe(true); // leap year
    expect(isValidISODate('2027-02-29')).toBe(false);
    expect(isValidISODate('2026-13-01')).toBe(false);
  });
});

describe('daysBetween', () => {
  it('counts whole days, including across a clock change and a new year', () => {
    expect(daysBetween('2026-12-21', '2026-12-21')).toBe(0);
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2); // UK clocks go forward on 29 March
    expect(daysBetween('2026-12-30', '2027-01-02')).toBe(3);
  });
});
