import type { AppData, Mistake, MistakeInput } from './types';

// All data lives in the browser's localStorage under one key, as JSON text.
// localStorage only stores strings, so we JSON.stringify when saving
// and JSON.parse when loading.

const STORAGE_KEY = 'mistakemap:data';
const BROKEN_KEY = 'mistakemap:data:broken';

function emptyData(): AppData {
  return { version: 1, mistakes: [] };
}

/** Loads saved data, or returns empty data if there is none yet. */
export function loadData(): AppData {
  const text = localStorage.getItem(STORAGE_KEY);
  if (text === null) return emptyData();

  try {
    const data = JSON.parse(text);
    if (data?.version === 1 && Array.isArray(data.mistakes)) {
      return data as AppData;
    }
  } catch {
    // fall through: the text wasn't valid JSON
  }

  // The saved data is damaged. Keep a copy under another key instead of
  // silently losing it, then start fresh.
  console.warn('MistakeMap: saved data was unreadable; a copy was kept under', BROKEN_KEY);
  localStorage.setItem(BROKEN_KEY, text);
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
