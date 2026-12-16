import { CARDS, COMUNIDADES, comunidadById, type Card, type Comunidad } from '../data/spain';
import { hint } from '../learn/match';
import { isMastered, newCard, type CardState, type Progress } from '../learn/progress';

/** What one card asks, by its step on the ladder (spec §5.2). */
export type Question =
  | { type: 'ver'; card: Card }
  /** whole = the whole map with pinch-zoom (mapa mudo); otherwise zoomed to the comunidad. */
  | { type: 'tap'; card: Card; whole: boolean }
  | { type: 'choose'; card: Card; options: string[] }
  | { type: 'type'; card: Card; hint: string | null; whole: boolean }
  /** The follow-up; options null = she types it. */
  | { type: 'whichComunidad'; card: Card; options: string[] | null }
  | { type: 'list'; comunidad: Comunidad; shown: 'first' | 'none' };

function shuffle<T>(xs: T[], rnd: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function questionFor(card: Card, c: CardState, _p: Progress, rnd: () => number = Math.random): Question {
  if (isMastered(c)) {
    // a review: no hints, typed or on the whole map
    return rnd() < 0.5 ? { type: 'type', card, hint: null, whole: true } : { type: 'tap', card, whole: true };
  }
  switch (c.step) {
    case 0: return { type: 'ver', card };
    case 1: return { type: 'tap', card, whole: false };
    case 2: return { type: 'choose', card, options: shuffle([card.name, ...distractors(card, 3, rnd)], rnd) };
    case 3: return { type: 'type', card, hint: hint(card.name, 'pistas'), whole: false };
    case 4: return { type: 'type', card, hint: hint(card.name, 'primera'), whole: false };
    case 5: return { type: 'type', card, hint: null, whole: false };
    default: return { type: 'tap', card, whole: true };
  }
}

/** Wrong names for a choice: the same comunidad first, then the same kind of card. */
export function distractors(card: Card, n: number, rnd: () => number = Math.random): string[] {
  if (card.kind === 'comunidad') {
    return shuffle(COMUNIDADES.filter((c) => c.id !== card.comunidad).map((c) => c.name), rnd).slice(0, n);
  }
  const others = CARDS.filter((c) => c.kind === 'province' && c.id !== card.id);
  const same = shuffle(others.filter((c) => c.comunidad === card.comunidad), rnd);
  const near = shuffle(others.filter((c) => c.comunidad !== card.comunidad && c.chunk === card.chunk), rnd);
  const rest = shuffle(others.filter((c) => c.comunidad !== card.comunidad && c.chunk !== card.chunk), rnd);
  return [...same, ...near, ...rest].slice(0, n).map((c) => c.name);
}

/** A tap anywhere on the card's shapes is right (a comunidad card has several). */
export function isRightTap(q: Question, code: string): boolean {
  return 'card' in q && q.card.shapes.includes(code);
}

/** "¿De qué comunidad es?": four names until the comunidad card itself is at Pistas, then typed. */
export function comunidadOptions(card: Card, p: Progress, rnd: () => number = Math.random): string[] | null {
  const own = p[`c-${card.comunidad}`] ?? newCard();
  if (own.step >= 3 || isMastered(own)) return null;
  const right = comunidadById(card.comunidad).name;
  const wrong = shuffle(COMUNIDADES.filter((c) => c.id !== card.comunidad && c.provinces.length > 1).map((c) => c.name), rnd).slice(0, 3);
  return shuffle([right, ...wrong], rnd);
}
