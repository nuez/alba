import { describe, it, expect } from 'vitest';
import { answer, newCard, openChunks, isDue, type CardState, type Progress } from '../src/learn/progress';
import { dayNumber } from '../src/learn/day';
import { CARDS } from '../src/data/spain';

const at = (step: number, extra: Partial<CardState> = {}): CardState => ({ ...newCard(), seen: true, step: step as any, ...extra });
const fresh = (): Progress => Object.fromEntries(CARDS.map((c) => [c.id, newCard()]));

describe('the ladder', () => {
  it('climbs one step on a right answer', () => {
    expect(answer(at(2), true, 100).step).toBe(3);
  });
  it('drops one step on a wrong answer, never below 0', () => {
    expect(answer(at(4), false, 100).step).toBe(3);
    expect(answer(at(0), false, 100).step).toBe(0);
  });
  it('masters a card that passes the mapa mudo step: box 0, due tomorrow', () => {
    const c = answer(at(6), true, 100);
    expect(c).toMatchObject({ box: 0, due: 101, everMastered: true });
  });
});

describe('reviews (Leitner)', () => {
  it('moves a right review to the next box, due after its interval', () => {
    expect(answer(at(6, { box: 2, due: 100, everMastered: true }), true, 100)).toMatchObject({ box: 3, due: 114 });
    expect(answer(at(6, { box: 0, due: 100, everMastered: true }), true, 100)).toMatchObject({ box: 1, due: 103 });
  });
  it('keeps the last box at 30 days', () => {
    expect(answer(at(6, { box: 4, due: 100, everMastered: true }), true, 100)).toMatchObject({ box: 4, due: 130 });
  });
  it('sends a wrong review back to the ladder at step 4, still coloured on her map', () => {
    expect(answer(at(6, { box: 3, due: 100, everMastered: true }), false, 100)).toMatchObject({ box: -1, step: 4, everMastered: true });
  });
  it('is due on or after its day', () => {
    expect(isDue(at(6, { box: 1, due: 100 }), 100)).toBe(true);
    expect(isDue(at(6, { box: 1, due: 101 }), 100)).toBe(false);
    expect(isDue(at(3), 100)).toBe(false);
  });
});

describe('chunks', () => {
  it('starts with only chunk 1 open', () => {
    expect(openChunks(fresh(), false)).toBe(1);
  });
  it('opens chunk 2 once every chunk-1 card has reached Pistas', () => {
    const p = fresh();
    for (const c of CARDS.filter((c) => c.chunk === 1)) p[c.id] = at(3);
    expect(openChunks(p, false)).toBe(2);
  });
  it('counts a mastered card as far enough', () => {
    const p = fresh();
    for (const c of CARDS.filter((c) => c.chunk === 1)) p[c.id] = at(4, { box: 1 });
    expect(openChunks(p, false)).toBe(2);
  });
  it('opens everything when the parents say so', () => {
    expect(openChunks(fresh(), true)).toBe(8);
  });
});

describe('dayNumber', () => {
  it('changes at local midnight, not after 24 hours', () => {
    const late = new Date(2026, 11, 16, 23, 55).getTime();
    const early = new Date(2026, 11, 17, 0, 5).getTime();
    expect(dayNumber(early) - dayNumber(late)).toBe(1);
    expect(dayNumber(new Date(2026, 11, 16, 0, 5).getTime())).toBe(dayNumber(late));
  });
});
