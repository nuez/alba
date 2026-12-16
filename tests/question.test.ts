import { describe, it, expect } from 'vitest';
import { distractors } from '../src/practice/question';
import { cardById } from '../src/data/spain';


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

