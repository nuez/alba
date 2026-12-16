import { CONFIG } from '../config';
import { CARDS, COMUNIDADES } from '../data/spain';
import { isDue, isMastered, newCard, type Progress } from './progress';

export interface Session {
  queue: string[];
  /** Cards answered so far. */
  done: number;
  startedAt: number;
  /** How often each card has been shown in this session. */
  shown: Record<string, number>;
}

/** The deck, one comunidad at a time: big ones and single-province ones interleaved, so provinces come first. */
export const DECK_ORDER = ['canarias', 'asturias', 'extremadura', 'cantabria', 'aragon', 'rioja', 'paisvasco', 'navarra', 'valenciana',
  'madrid', 'cataluna', 'murcia', 'galicia', 'baleares', 'clm', 'ceuta', 'andalucia', 'melilla', 'cyl'];

/** Every card in deck order: a comunidad's own card first, then its provinces. */
const DECK: string[] = DECK_ORDER.flatMap((com) => {
  const cards = CARDS.filter((c) => c.comunidad === com);
  return [...cards.filter((c) => c.kind === 'comunidad'), ...cards.filter((c) => c.kind !== 'comunidad')].map((c) => c.id);
});

const state = (p: Progress, id: string) => p[id] ?? newCard();
const between = (min: number, max: number, rnd: () => number) => min + Math.floor(rnd() * (max - min + 1));

/** Due reviews (soonest first), then the cards she doesn't know yet, in deck order. */
export function startSession(p: Progress, today: number, startedAt = Date.now(), size: number = CONFIG.sessionCards): Session {
  const due = DECK.filter((id) => isDue(state(p, id), today)).sort((a, b) => state(p, a).due - state(p, b).due);
  const unknown = DECK.filter((id) => !isMastered(state(p, id)));
  let queue = [...due, ...unknown];
  if (!queue.length) {
    // she knows everything and nothing is due: review the soonest ones early
    queue = DECK.slice().sort((a, b) => state(p, a).due - state(p, b).due);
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

/** A card she didn't know comes back 3 to 5 cards later: it is the 3rd to 5th card from now. */
export function requeue(s: Session, id: string, rnd: () => number = Math.random): void {
  insert(s, id, between(CONFIG.requeueMin, CONFIG.requeueMax, rnd) - 1);
}

/** A card she knew once comes back later, so it can be known in one session (up to 4 showings). */
export function again(s: Session, id: string, rnd: () => number = Math.random): void {
  if ((s.shown[id] ?? 0) >= CONFIG.maxShowsPerSession) return;
  insert(s, id, between(CONFIG.againMin, CONFIG.againMax, rnd));
}

/** Comunidades with several provinces, each of them known at least once: ready for a spelling round. */
export function listRoundsReady(p: Progress): string[] {
  return COMUNIDADES.filter((c) => c.provinces.length > 1 && c.provinces.every((code) => {
    const s = state(p, `p-${code}`);
    return s.step >= 1 || isMastered(s);
  })).map((c) => c.id);
}
