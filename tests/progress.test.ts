import { describe, it, expect } from 'vitest';
import { answer, newCard, isDue, type CardState } from '../src/learn/progress';
import { dayNumber } from '../src/learn/day';

const at = (step: number, extra: Partial<CardState> = {}): CardState => ({ ...newCard(), seen: true, step: step as any, ...extra });

describe('flashcards', () => {
  it('counts a first "Me la sabía" as one in a row, not yet known', () => {
    expect(answer(newCard(), true, 100)).toMatchObject({ step: 1, box: -1, seen: true, everMastered: false });
  });
  it('knows a card the second time in a row: box 0, due tomorrow, painted', () => {
    expect(answer(at(1), true, 100)).toMatchObject({ box: 0, due: 101, everMastered: true });
  });
  it('starts the count again after a "No me la sabía"', () => {
    expect(answer(at(1), false, 100)).toMatchObject({ step: 0, box: -1, seen: true });
  });
  it('lets an old ladder step of 2 or more graduate on the next "Me la sabía"', () => {
    expect(answer(at(4), true, 100)).toMatchObject({ box: 0, everMastered: true });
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
  it('sends a review she didn\'t know back to new, still coloured on her map', () => {
    expect(answer(at(0, { box: 3, due: 100, everMastered: true }), false, 100)).toMatchObject({ box: -1, step: 0, everMastered: true });
  });
  it('is due on or after its day', () => {
    expect(isDue(at(6, { box: 1, due: 100 }), 100)).toBe(true);
    expect(isDue(at(6, { box: 1, due: 101 }), 100)).toBe(false);
    expect(isDue(at(3), 100)).toBe(false);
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
