import { SUBJECTS } from '../options';
import type { AppData, Mistake, PlanItem, Subject, WeeklyPlan } from '../types';
import { isValidISODate } from './dates';
import { validateMistake } from './validation';

// Export: turn your data into a JSON file you can keep.
// Import: read such a file back, checking EVERYTHING in it first.
//
// An imported file could have been edited by hand, damaged, or not be ours
// at all, so we never trust it. Every mistake goes through the same
// validateMistake() rules as the Log form (whole marks above 0, no future
// dates, and so on). If any mistake is wrong, nothing is imported, so you
// never end up with half a file.

export const APP_NAME = 'MistakeMap';
export const MAX_IMPORT_MISTAKES = 5000;
export const MAX_IMPORT_BYTES = 2 * 1024 * 1024; // 2 MB is far more than real data needs
const MAX_ERRORS_SHOWN = 5;

/** The contents of an export file. */
export interface ExportFile {
  app: typeof APP_NAME;
  version: 1;
  exportedAt: string; // "YYYY-MM-DD"
  mistakes: Mistake[];
  plan: WeeklyPlan | null;
}

export function buildExport(data: AppData, today: string): ExportFile {
  return { app: APP_NAME, version: 1, exportedAt: today, mistakes: data.mistakes, plan: data.plan };
}

export function exportFileName(today: string): string {
  return `mistakemap-backup-${today}.json`;
}

export type ImportResult =
  | { ok: true; data: AppData; warnings: string[] }
  | { ok: false; error: string; details: string[] };

/** Reads and checks the text of an import file. `today` is used for the "no future dates" rule. */
export function parseImport(text: string, today: string): ImportResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return fail("This file isn't valid JSON. Choose a backup file exported from MistakeMap.");
  }

  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return fail("This file doesn't look like a MistakeMap backup.");
  }
  const file = raw as Record<string, unknown>;

  if (file.app !== undefined && file.app !== APP_NAME) {
    return fail("This file doesn't look like a MistakeMap backup.");
  }
  if (typeof file.version === 'number' && file.version > 1) {
    return fail('This backup was made by a newer version of MistakeMap.');
  }
  if (file.version !== 1 || !Array.isArray(file.mistakes)) {
    return fail("This file doesn't look like a MistakeMap backup.");
  }
  if (file.mistakes.length > MAX_IMPORT_MISTAKES) {
    return fail(`This file has more than ${MAX_IMPORT_MISTAKES} mistakes, which is more than MistakeMap can import.`);
  }

  // Check every mistake. Collect problems instead of stopping at the first,
  // so the message can say what's wrong.
  const mistakes: Mistake[] = [];
  const problems: string[] = [];
  const seenIds = new Set<string>();

  file.mistakes.forEach((entry, index) => {
    const label = `Entry ${index + 1}`;
    const result = validateMistake(entry, today);
    if (!result.ok) {
      for (const message of Object.values(result.errors)) problems.push(`${label}: ${message}`);
      return;
    }

    const { id, isSample } = entry as Record<string, unknown>;
    if (typeof id !== 'string' || id.trim() === '' || id.length > 100) {
      problems.push(`${label}: is missing its id.`);
      return;
    }
    if (seenIds.has(id)) {
      problems.push(`${label}: has the same id as an earlier entry.`);
      return;
    }
    seenIds.add(id);

    // Build a clean object: only the fields we know about are kept,
    // so anything extra in the file is simply dropped.
    const mistake: Mistake = { id, ...result.value };
    if (isSample === true) mistake.isSample = true;
    mistakes.push(mistake);
  });

  if (problems.length > 0) {
    const shown = problems.slice(0, MAX_ERRORS_SHOWN);
    if (problems.length > MAX_ERRORS_SHOWN) shown.push(`…and ${problems.length - MAX_ERRORS_SHOWN} more.`);
    return { ok: false, error: 'Nothing was imported, because some entries in this file are not valid:', details: shown };
  }

  // The plan is less important (you can always make a new one), so a broken
  // plan is skipped with a warning instead of stopping the import.
  const warnings: string[] = [];
  let plan: WeeklyPlan | null = null;
  if (file.plan !== undefined && file.plan !== null) {
    plan = parsePlan(file.plan);
    if (!plan) warnings.push("The weekly plan in this file couldn't be read, so it was skipped. You can make a new one.");
  }

  return { ok: true, data: { version: 1, mistakes, plan }, warnings };
}

/** Checks a plan from a file. Returns a clean copy, or null if anything is wrong. */
export function parsePlan(raw: unknown): WeeklyPlan | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const plan = raw as Record<string, unknown>;
  if (typeof plan.weekStart !== 'string' || !isValidISODate(plan.weekStart) || !Array.isArray(plan.items)) return null;

  const items: PlanItem[] = [];
  for (const rawItem of plan.items) {
    if (typeof rawItem !== 'object' || rawItem === null) return null;
    const item = rawItem as Record<string, unknown>;
    const validText = (value: unknown, max: number) => typeof value === 'string' && value.length <= max;
    if (
      !validText(item.id, 200) ||
      (item.kind !== 'topic' && item.kind !== 'timed') ||
      !SUBJECTS.includes(item.subject as Subject) ||
      (item.topic !== undefined && !validText(item.topic, 40)) ||
      typeof item.minutes !== 'number' ||
      !Number.isInteger(item.minutes) ||
      item.minutes < 1 ||
      item.minutes > 240 ||
      !validText(item.reason, 300) ||
      !validText(item.tip, 300) ||
      typeof item.done !== 'boolean'
    ) {
      return null;
    }
    const clean: PlanItem = {
      id: item.id as string,
      kind: item.kind,
      subject: item.subject as Subject,
      minutes: item.minutes,
      reason: item.reason as string,
      tip: item.tip as string,
      done: item.done,
    };
    if (typeof item.topic === 'string') clean.topic = item.topic;
    items.push(clean);
  }
  return { weekStart: plan.weekStart, items };
}

function fail(error: string): ImportResult {
  return { ok: false, error, details: [] };
}
