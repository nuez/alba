import { describe, it, expect } from 'vitest';
import { defaultState, load, save, markPlayed, STORAGE_KEY } from '../src/state/store';
import { newCard } from '../src/learn/progress';

function mem(): Storage {
  const m = new Map<string, string>();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k), clear: () => m.clear(), key: () => null, length: 0 } as Storage;
}

describe('store', () => {
  it('starts with all 62 cards new', () => {
    const s = defaultState();
    expect(Object.keys(s.progress)).toHaveLength(62);
    expect(s.progress['p-23']).toEqual(newCard());
    expect(s.settings.requireAccents).toBe(false);
    expect(s.settings.voice).toBe(true);
  });
  it('saves and loads', () => {
    const st = mem();
    const s = defaultState();
    s.progress['p-23'] = { ...newCard(), step: 4, seen: true };
    s.retoBest = 12;
    s.ownTricks.galicia = 'mi truco';
    save(s, st);
    expect(load(st)).toEqual(s);
  });
  it('falls back to the default on broken JSON or a wrong version', () => {
    const st = mem();
    st.setItem(STORAGE_KEY, '{nope');
    expect(load(st)).toEqual(defaultState());
    st.setItem(STORAGE_KEY, JSON.stringify({ version: 7 }));
    expect(load(st)).toEqual(defaultState());
  });
  it('fills in settings an older save does not have', () => {
    const st = mem();
    st.setItem(STORAGE_KEY, JSON.stringify({ version: 1, settings: { voice: false } }));
    const s = load(st);
    expect(s.settings.voice).toBe(false);
    expect(s.settings.requireAccents).toBe(false);
    expect(s.settings.sessionCards).toBe(30);
  });
  it('drops unknown cards, adds missing ones and resets broken ones', () => {
    const st = mem();
    st.setItem(STORAGE_KEY, JSON.stringify({ version: 1, progress: {
      'p-99': { ...newCard(), step: 3 },
      'p-23': { ...newCard(), step: 9 },
      'p-27': { ...newCard(), step: 6, box: 1, due: null },
      'p-15': { step: 2, box: -1, due: 0, everMastered: false, seen: true },
    } }));
    const s = load(st);
    expect(s.progress['p-99']).toBeUndefined();
    expect(Object.keys(s.progress)).toHaveLength(62);
    expect(s.progress['p-23']).toEqual(newCard());
    expect(s.progress['p-27']).toEqual(newCard());
    expect(s.progress['p-15'].step).toBe(2);
  });
  it('keeps the streak on the same day, adds one the next day, restarts after a gap', () => {
    const s = defaultState();
    markPlayed(s, 100);
    expect(s.streak).toBe(1);
    markPlayed(s, 100);
    expect(s.streak).toBe(1);
    markPlayed(s, 101);
    expect(s.streak).toBe(2);
    markPlayed(s, 104);
    expect(s.streak).toBe(1);
    expect(s.lastDay).toBe(104);
  });
});
