import { describe, it, expect } from 'vitest';
import { questionFor, distractors, isRightTap, comunidadOptions } from '../src/practice/question';
import { cardById, COMUNIDADES } from '../src/data/spain';
import { newCard, type CardState, type Progress, type Step } from '../src/learn/progress';
import { defaultState } from '../src/state/store';

const at = (step: number, extra: Partial<CardState> = {}): CardState => ({ ...newCard(), seen: true, step: step as Step, ...extra });
const p = (): Progress => defaultState().progress;
const half = () => 0.5;

describe('questionFor', () => {
  const jaen = cardById('p-23');
  it('follows the ladder', () => {
    expect(questionFor(jaen, at(0), p(), half).type).toBe('ver');
    expect(questionFor(jaen, at(1), p(), half)).toMatchObject({ type: 'tap', whole: false });
    expect(questionFor(jaen, at(2), p(), half).type).toBe('choose');
    expect(questionFor(jaen, at(3), p(), half)).toMatchObject({ type: 'type', hint: 'J _ _ _' });
    expect(questionFor(jaen, at(4), p(), half)).toMatchObject({ type: 'type', hint: 'J…' });
    expect(questionFor(jaen, at(5), p(), half)).toMatchObject({ type: 'type', hint: null });
    expect(questionFor(jaen, at(6), p(), half)).toMatchObject({ type: 'tap', whole: true });
  });
  it('reviews a mastered card without hints, by typing or on the whole map', () => {
    const q1 = questionFor(jaen, at(6, { box: 2 }), p(), () => 0.1);
    const q2 = questionFor(jaen, at(6, { box: 2 }), p(), () => 0.9);
    expect([q1, q2].map((q) => q.type).sort()).toEqual(['tap', 'type']);
    for (const q of [q1, q2]) if (q.type === 'type') expect(q.hint).toBeNull(); else expect(q).toMatchObject({ whole: true });
  });
  it('gives 4 different names, one of them right', () => {
    const q = questionFor(jaen, at(2), p(), Math.random);
    if (q.type !== 'choose') throw new Error();
    expect(new Set(q.options).size).toBe(4);
    expect(q.options).toContain('Jaén');
  });
  it('offers only comunidad names for a comunidad card', () => {
    const q = questionFor(cardById('c-galicia'), at(2), p(), Math.random);
    if (q.type !== 'choose') throw new Error();
    const names = COMUNIDADES.map((c) => c.name);
    for (const o of q.options) expect(names).toContain(o);
  });
});

describe('distractors', () => {
  it('takes provinces of the same comunidad first', () => {
    const ds = distractors(cardById('p-23'), 3, Math.random);
    const andalucia = ['Huelva', 'Sevilla', 'Córdoba', 'Cádiz', 'Málaga', 'Granada', 'Almería'];
    for (const d of ds) expect(andalucia).toContain(d);
  });
  it('fills in from other cards for a single-province comunidad', () => {
    const ds = distractors(cardById('p-28'), 3, Math.random);
    expect(ds).toHaveLength(3);
    expect(ds).not.toContain('Madrid');
  });
});

describe('isRightTap', () => {
  it('takes a tap on the province', () => {
    const q = questionFor(cardById('p-23'), at(1), p(), half);
    expect(isRightTap(q, '23')).toBe(true);
    expect(isRightTap(q, '18')).toBe(false);
  });
  it('takes a tap anywhere in the comunidad for a comunidad card', () => {
    const q = questionFor(cardById('c-galicia'), at(1), p(), half);
    expect(isRightTap(q, '32')).toBe(true);
    expect(isRightTap(q, '24')).toBe(false);
  });
});

describe('comunidadOptions', () => {
  it('offers choices while the comunidad card is below Pistas, then asks to type it', () => {
    const prog = p();
    const opts = comunidadOptions(cardById('p-23'), prog, Math.random);
    expect(opts).toHaveLength(4);
    expect(opts).toContain('Andalucía');
    prog['c-andalucia'] = at(3);
    expect(comunidadOptions(cardById('p-23'), prog, Math.random)).toBeNull();
  });
});
