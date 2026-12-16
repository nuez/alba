import { CONFIG } from '../config';
import { CARDS, COMUNIDADES } from '../data/spain';
import { isDue, isMastered, openChunks, newCard, type Progress } from './progress';

export interface Session {
  queue: string[];
  /** Cards answered so far. */
  done: number;
  startedAt: number;
  /** How often each card has been shown in this session. */
  shown: Record<string, number>;
}

const state = (p: Progress, id: string) => p[id] ?? newCard();
const between = (min: number, max: number, rnd: () => number) => min + Math.floor(rnd() * (max - min + 1));

/** Due reviews, then cards on the ladder (lowest step first), then new cards of the open chunks (spec §5.4). */
export function startSession(p: Progress, today: number, openAll: boolean, startedAt = Date.now(), size: number = CONFIG.sessionCards): Session {
  const open = openChunks(p, openAll);
  const due = CARDS.filter((c) => isDue(state(p, c.id), today)).sort((a, b) => state(p, a.id).due - state(p, b.id).due);
  const ladder = CARDS.filter((c) => c.chunk <= open && state(p, c.id).seen && !isMastered(state(p, c.id)))
    .sort((a, b) => state(p, a.id).step - state(p, b.id).step);
  const fresh = CARDS.filter((c) => c.chunk <= open && !state(p, c.id).seen);
  let queue = [...due, ...ladder, ...fresh].map((c) => c.id);
  if (!queue.length) {
    // everything open is mastered and nothing is due: review the soonest ones early
    queue = CARDS.filter((c) => isMastered(state(p, c.id))).sort((a, b) => state(p, a.id).due - state(p, b.id).due).map((c) => c.id);
  }
  return { queue: queue.slice(0, size), done: 0, startedAt, shown: {} };
}

/** The next card, counted as shown. */
export function take(s: Session): string | undefined {
  const id = s.queue.shift();
  if (id) s.shown[id] = (s.shown[id] ?? 0) + 1;
  return id;
}

function insert(s: Session, id: string, at: number) {
  s.queue.splice(Math.min(at, s.queue.length), 0, id);
}

/** A wrong card comes back 3 to 5 cards later: it is the 3rd to 5th card from now. */
export function requeue(s: Session, id: string, rnd: () => number = Math.random): void {
  insert(s, id, between(CONFIG.requeueMin, CONFIG.requeueMax, rnd) - 1);
}

/** A card on the ladder answered right comes back later, so it can climb in one session (up to 3 times). */
export function again(s: Session, id: string, rnd: () => number = Math.random): void {
  if ((s.shown[id] ?? 0) >= CONFIG.maxShowsPerSession) return;
  insert(s, id, between(CONFIG.againMin, CONFIG.againMax, rnd));
}

/** Comunidades whose provinces are all at Pistas or beyond: ready for a "Lista" round (spec §5.3). */
export function listRoundsReady(p: Progress): string[] {
  return COMUNIDADES.filter((c) => c.provinces.length > 1 && c.provinces.every((code) => {
    const s = state(p, `p-${code}`);
    return s.step >= 3 || isMastered(s);
  })).map((c) => c.id);
}
