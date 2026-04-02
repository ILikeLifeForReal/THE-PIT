import type { SaveData } from '../types';

const STORAGE_KEY = 'the-pit-save';

export function loadSave(): SaveData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { bestHeightMeters: 0, bestTimeRemaining: 0 };
    }

    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return {
      bestHeightMeters: parsed.bestHeightMeters ?? 0,
      bestTimeRemaining: parsed.bestTimeRemaining ?? 0,
    };
  } catch {
    return { bestHeightMeters: 0, bestTimeRemaining: 0 };
  }
}

export function saveRun(heightMeters: number, timeRemaining: number): SaveData {
  const previous = loadSave();
  const next: SaveData = {
    bestHeightMeters: Math.max(previous.bestHeightMeters, heightMeters),
    bestTimeRemaining: Math.max(previous.bestTimeRemaining, timeRemaining),
  };
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  return next;
}
