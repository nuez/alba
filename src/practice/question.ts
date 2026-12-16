import { CARDS, COMUNIDADES, type Card } from '../data/spain';

function shuffle<T>(xs: T[], rnd: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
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
