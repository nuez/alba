import { CARDS, COMUNIDADES } from '../data/spain';
import { newCard, type CardState, type Progress } from '../learn/progress';
import { CONFIG } from '../config';

export interface Settings {
  voice: boolean;
  rate: number;
  /** A missing accent counts as wrong (spec §6.3). Off by default. */
  requireAccents: boolean;
  /** Every chunk open at once (parents' corner). */
  openAll: boolean;
  sessionMinutes: number;
  sessionCards: number;
}

export interface AppState {
  version: 1;
  progress: Progress;
  /** Days in a row with a session. */
  streak: number;
  /** dayNumber of the last session. */
  lastDay: number;
  /** Best Reto score. */
  retoBest: number;
  /** Her own tricks, by comunidad id; shown instead of ours. */
  ownTricks: Record<string, string>;
  /** Lista rounds done, by comunidad id. */
  listRounds: Record<string, number>;
  settings: Settings;
}

export const STORAGE_KEY = 'alba-provincias-v1';

export function defaultState(): AppState {
  return {
    version: 1,
    progress: Object.fromEntries(CARDS.map((c) => [c.id, newCard()])),
    streak: 0,
    lastDay: 0,
    retoBest: 0,
    ownTricks: {},
    listRounds: {},
    settings: {
      voice: true, rate: 1, requireAccents: false, openAll: false,
      sessionMinutes: CONFIG.sessionMinutes, sessionCards: CONFIG.sessionCards,
    },
  };
}

const browserStorage = (): Storage | undefined => {
  try { return globalThis.localStorage; } catch { return undefined; }
};

const isObj = (v: unknown): v is Record<string, any> => !!v && typeof v === 'object' && !Array.isArray(v);
const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);

function cleanCard(v: unknown): CardState {
  if (!isObj(v)) return newCard();
  const ok = Number.isInteger(v.step) && v.step >= 0 && v.step <= 6
    && Number.isInteger(v.box) && v.box >= -1 && v.box < CONFIG.leitnerDays.length
    && typeof v.due === 'number' && Number.isFinite(v.due)
    && typeof v.everMastered === 'boolean' && typeof v.seen === 'boolean';
  return ok ? { step: v.step, box: v.box, due: v.due, everMastered: v.everMastered, seen: v.seen } : newCard();
}

const strings = (v: unknown, keys: string[]) =>
  isObj(v) ? Object.fromEntries(Object.entries(v).filter(([k, x]) => keys.includes(k) && typeof x === 'string' && x.trim())) : {};
const counts = (v: unknown, keys: string[]) =>
  isObj(v) ? Object.fromEntries(Object.entries(v).filter(([k, x]) => keys.includes(k) && typeof x === 'number' && Number.isFinite(x))) : {};

/** Never throws: anything odd falls back to the default, field by field. */
export function load(storage: Storage | undefined = browserStorage()): AppState {
  const d = defaultState();
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    if (!raw) return d;
    const s = JSON.parse(raw);
    if (!isObj(s) || s.version !== 1) return d;
    const progress: Progress = {};
    for (const c of CARDS) progress[c.id] = isObj(s.progress) && c.id in s.progress ? cleanCard(s.progress[c.id]) : newCard();
    const set = isObj(s.settings) ? s.settings : {};
    const ids = COMUNIDADES.map((c) => c.id);
    return {
      version: 1,
      progress,
      streak: num(s.streak, 0),
      lastDay: num(s.lastDay, 0),
      retoBest: num(s.retoBest, 0),
      ownTricks: strings(s.ownTricks, ids),
      listRounds: counts(s.listRounds, ids),
      settings: {
        voice: bool(set.voice, d.settings.voice),
        rate: num(set.rate, d.settings.rate),
        requireAccents: bool(set.requireAccents, d.settings.requireAccents),
        openAll: bool(set.openAll, d.settings.openAll),
        sessionMinutes: num(set.sessionMinutes, d.settings.sessionMinutes),
        sessionCards: num(set.sessionCards, d.settings.sessionCards),
      },
    };
  } catch {
    return d;
  }
}

export function save(s: AppState, storage: Storage | undefined = browserStorage()): void {
  try { storage?.setItem(STORAGE_KEY, JSON.stringify(s)); } catch { /* storage full or blocked: keep playing */ }
}

/** Count today towards the streak: same day no change, the next day +1, after a gap back to 1. */
export function markPlayed(s: AppState, today: number): void {
  if (s.lastDay === today && s.streak > 0) return;
  s.streak = s.lastDay === today - 1 && s.streak > 0 ? s.streak + 1 : 1;
  s.lastDay = today;
}

