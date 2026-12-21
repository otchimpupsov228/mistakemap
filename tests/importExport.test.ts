import { describe, expect, it } from 'vitest';
import { buildExport, exportFileName, MAX_IMPORT_MISTAKES, parseImport } from '../src/logic/importExport';
import { generatePlan } from '../src/logic/plan';
import type { AppData, Mistake } from '../src/types';

const TODAY = '2026-12-21';

function mistake(overrides: Partial<Mistake> = {}): Mistake {
  return {
    id: 'm1',
    level: 'A-Level',
    subject: 'maths',
    paper: 'June 2023 Paper 2',
    topic: 'Integration',
    questionRef: 'Q5',
    marksLost: 3,
    errorType: 'careless',
    date: '2026-12-20',
    ...overrides,
  };
}

/** Builds the text of an export file, with some mistakes changed. */
function fileWith(mistakes: unknown[], extra: Record<string, unknown> = {}): string {
  return JSON.stringify({ app: 'MistakeMap', version: 1, exportedAt: TODAY, mistakes, plan: null, ...extra });
}

describe('export then import', () => {
  it('gives back exactly the same data (a "round trip")', () => {
    const mistakes = [mistake({ id: 'a' }), mistake({ id: 'b', note: 'A note', isSample: true })];
    const data: AppData = { version: 1, mistakes, plan: generatePlan(mistakes, TODAY) };

    const text = JSON.stringify(buildExport(data, TODAY));
    const result = parseImport(text, TODAY);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data).toEqual(data);
      expect(result.warnings).toEqual([]);
    }
  });

  it('names the file with the date', () => {
    expect(exportFileName(TODAY)).toBe('mistakemap-backup-2026-12-21.json');
  });
});

describe('parseImport rejects files that are not backups', () => {
  it.each([
    ['not JSON', '{ this is not json', "isn't valid JSON"],
    ['a list instead of an object', '[1, 2, 3]', "doesn't look like"],
    ['another app', JSON.stringify({ app: 'OtherApp', version: 1, mistakes: [] }), "doesn't look like"],
    ['no mistakes list', JSON.stringify({ app: 'MistakeMap', version: 1 }), "doesn't look like"],
    ['a newer version', JSON.stringify({ app: 'MistakeMap', version: 2, mistakes: [] }), 'newer version'],
  ])('%s', (_name, text, message) => {
    const result = parseImport(text, TODAY);
    expect(result.ok).toBe(false);
    expect(!result.ok && result.error).toContain(message);
  });

  it('rejects files with too many mistakes', () => {
    const many = Array.from({ length: MAX_IMPORT_MISTAKES + 1 }, (_, i) => mistake({ id: `m${i}` }));
    expect(parseImport(fileWith(many), TODAY).ok).toBe(false);
  });
});

describe('parseImport checks every mistake with the same rules as the form', () => {
  it.each([
    ['0 marks', { marksLost: 0 }],
    ['negative marks', { marksLost: -2 }],
    ['half a mark', { marksLost: 2.5 }],
    ['marks as text', { marksLost: '3' }],
    ['a future date', { date: '2026-12-22' }],
    ['an impossible date', { date: '2026-02-30' }],
    ['an unknown subject', { subject: 'chemistry' }],
  ])('rejects %s, and says which entry', (_name, change) => {
    const result = parseImport(fileWith([mistake({ id: 'ok' }), { ...mistake({ id: 'bad' }), ...change }]), TODAY);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.details[0]).toMatch(/^Entry 2: /);
    }
  });

  it('imports nothing if even one entry is wrong (all or nothing)', () => {
    const result = parseImport(fileWith([mistake({ id: 'a' }), mistake({ id: 'b', marksLost: 0 })]), TODAY);
    expect(result.ok).toBe(false);
  });

  it('rejects missing and duplicate ids', () => {
    const { id: _removed, ...noId } = mistake();
    expect(parseImport(fileWith([noId]), TODAY).ok).toBe(false);
    expect(parseImport(fileWith([mistake({ id: 'same' }), mistake({ id: 'same' })]), TODAY).ok).toBe(false);
  });

  it('shows at most 5 problems, then says how many more', () => {
    const bad = Array.from({ length: 8 }, (_, i) => mistake({ id: `m${i}`, marksLost: 0 }));
    const result = parseImport(fileWith(bad), TODAY);
    expect(!result.ok && result.details).toHaveLength(6);
    expect(!result.ok && result.details[5]).toBe('…and 3 more.');
  });

  it('drops fields it does not know about', () => {
    const result = parseImport(fileWith([{ ...mistake(), secret: 'x', isSample: 'yes' }]), TODAY);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.mistakes[0]).toEqual(mistake()); // no `secret`, and isSample must be true to count
    }
  });
});

describe('parseImport and the weekly plan', () => {
  it('skips a broken plan with a warning, but still imports the mistakes', () => {
    const result = parseImport(fileWith([mistake()], { plan: { weekStart: 'soon', items: 'lots' } }), TODAY);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.plan).toBeNull();
      expect(result.data.mistakes).toHaveLength(1);
      expect(result.warnings).toHaveLength(1);
    }
  });

  it('skips a plan whose items have impossible minutes', () => {
    const plan = generatePlan([mistake()], TODAY);
    plan.items[0].minutes = -5;
    const result = parseImport(fileWith([mistake()], { plan }), TODAY);
    expect(result.ok && result.data.plan).toBeNull();
  });
});
