import type { AppData, Mistake, MistakeInput, WeeklyPlan } from './types';

// All data lives in the browser's localStorage under one key, as JSON text.
// localStorage only stores strings, so we JSON.stringify when saving
// and JSON.parse when loading.

const STORAGE_KEY = 'mistakemap:data';
const BROKEN_KEY = 'mistakemap:data:broken';
// When you last exported a backup, kept apart from your data so an import doesn't change it.
const BACKUP_KEY = 'mistakemap:lastBackup';

function emptyData(): AppData {
  return { version: 1, mistakes: [], plan: null };
}

/** Loads saved data, or returns empty data if there is none yet. */
export function loadData(): AppData {
  let text: string | null;
  try {
    text = localStorage.getItem(STORAGE_KEY);
  } catch {
    return emptyData(); // storage is blocked; storageWorks() warns the user
  }
  if (text === null) return emptyData();

  try {
    const data = JSON.parse(text);
    if (data?.version === 1 && Array.isArray(data.mistakes)) {
      // Data saved before plans existed has no `plan` key yet.
      return { version: 1, mistakes: data.mistakes, plan: data.plan ?? null };
    }
  } catch {
    // fall through: the text wasn't valid JSON
  }

  // The saved data is damaged. Keep a copy under another key instead of
  // silently losing it, then start fresh.
  console.warn('MistakeMap: saved data was unreadable; a copy was kept under', BROKEN_KEY);
  try {
    localStorage.setItem(BROKEN_KEY, text);
  } catch {
    // nothing more we can do
  }
  return emptyData();
}

/**
 * Saves all data. Returns false if the browser refused
 * (for example, storage is full or blocked in a private window).
 */
export function saveData(data: AppData): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

/**
 * True if this browser lets us save. Some browsers block storage
 * (for example with all cookies and site data turned off).
 */
export function storageWorks(): boolean {
  try {
    const testKey = 'mistakemap:test';
    localStorage.setItem(testKey, '1');
    localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

/** Makes a unique id for a new mistake. */
function newId(): string {
  // crypto.randomUUID() only works on https or localhost. When classmates
  // test over plain http on the local network it is missing, so we fall
  // back to a time + random id, which is unique enough for one device.
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

/** Adds an already-validated mistake. Returns the saved mistake, or null if saving failed. */
export function addMistake(input: MistakeInput): Mistake | null {
  const data = loadData();
  const mistake: Mistake = { id: newId(), ...input };
  data.mistakes.push(mistake);
  return saveData(data) ? mistake : null;
}

/** Finds one mistake by its id (or undefined if it doesn't exist). */
export function getMistake(id: string): Mistake | undefined {
  return loadData().mistakes.find((m) => m.id === id);
}

/** Replaces a mistake's details, keeping its id and sample flag. Returns false if it failed. */
export function updateMistake(id: string, input: MistakeInput): boolean {
  const data = loadData();
  const index = data.mistakes.findIndex((m) => m.id === id);
  if (index === -1) return false;
  const old = data.mistakes[index];
  // Build the new object from the input so a removed note really disappears.
  data.mistakes[index] = { id: old.id, ...input, ...(old.isSample ? { isSample: true } : {}) };
  return saveData(data);
}

/**
 * Deletes a mistake. Returns the deleted mistake and where it was,
 * so the Undo button can put it back in the same place.
 */
export function deleteMistake(id: string): { mistake: Mistake; index: number } | null {
  const data = loadData();
  const index = data.mistakes.findIndex((m) => m.id === id);
  if (index === -1) return null;
  const [mistake] = data.mistakes.splice(index, 1);
  return saveData(data) ? { mistake, index } : null;
}

/** Puts a deleted mistake back where it was (used by Undo). */
export function restoreMistake(mistake: Mistake, index: number): boolean {
  const data = loadData();
  data.mistakes.splice(index, 0, mistake);
  return saveData(data);
}

/** True if any sample (demo) entries are loaded. */
export function hasSampleData(): boolean {
  return loadData().mistakes.some((m) => m.isSample);
}

/** Adds the demo entries, each marked with isSample so they can be cleared later. */
export function addSampleData(samples: MistakeInput[]): boolean {
  const data = loadData();
  data.mistakes = data.mistakes.filter((m) => !m.isSample); // never load them twice
  data.mistakes.push(...samples.map((input) => ({ id: newId(), ...input, isSample: true })));
  return saveData(data);
}

/** Removes only the demo entries. The user's real entries are kept. */
export function clearSampleData(): boolean {
  const data = loadData();
  data.mistakes = data.mistakes.filter((m) => !m.isSample);
  return saveData(data);
}

/** Saves this week's plan (replacing the old one). */
export function savePlan(plan: WeeklyPlan): boolean {
  const data = loadData();
  data.plan = plan;
  return saveData(data);
}

/** Ticks or unticks one plan item. */
export function setPlanItemDone(itemId: string, done: boolean): boolean {
  const data = loadData();
  const item = data.plan?.items.find((i) => i.id === itemId);
  if (!item) return false;
  item.done = done;
  return saveData(data);
}

/** Replaces everything with imported data (already checked by parseImport). */
export function replaceAllData(data: AppData): boolean {
  return saveData(data);
}

/** Deletes all MistakeMap data from this browser. */
export function deleteAllData(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(BACKUP_KEY);
  } catch {
    // storage is blocked, so there's nothing saved to delete
  }
}

/** The date ("YYYY-MM-DD") of your last export, or null if you've never exported. */
export function getLastBackup(): string | null {
  try {
    return localStorage.getItem(BACKUP_KEY);
  } catch {
    return null;
  }
}

export function setLastBackup(date: string): void {
  try {
    localStorage.setItem(BACKUP_KEY, date);
  } catch {
    // Not important enough to bother the user if this fails.
  }
}
