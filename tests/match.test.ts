import { describe, it, expect } from 'vitest';
import { judge, hint, missingAccents } from '../src/learn/match';
import { cardById, CARDS } from '../src/data/spain';

const card = (name: string) => CARDS.find((c) => c.name === name)!;

describe('judge', () => {
  it('takes a right answer whatever the case and spaces', () => {
    expect(judge(' JAÉN ', card('Jaén'), false)).toBe('right');
  });
  it('counts a missing accent as right unless accents are required', () => {
    expect(judge('jaen', card('Jaén'), false)).toBe('accents');
    expect(judge('jaen', card('Jaén'), true)).toBe('wrong');
    expect(judge('Leon', card('León'), false)).toBe('accents');
  });
  it('treats ñ as its own letter, not an accented n', () => {
    expect(judge('Coruna', card('A Coruña'), false)).toBe('wrong');
  });
  it('lets the article go', () => {
    expect(judge('Coruña', card('A Coruña'), false)).toBe('right');
    expect(judge('Rioja', cardById('p-26'), false)).toBe('right');
  });
  it('takes the older Castilian names', () => {
    expect(judge('La Coruña', card('A Coruña'), false)).toBe('right');
    expect(judge('Gerona', card('Girona'), false)).toBe('right');
    expect(judge('Lerida', card('Lleida'), false)).toBe('accents');
    expect(judge('Vizcaya', card('Bizkaia'), false)).toBe('right');
  });
  it('treats a hyphen and a space alike', () => {
    expect(judge('Castilla La Mancha', card('Castilla-La Mancha'), false)).toBe('right');
  });
  it('takes the long names of comunidades', () => {
    expect(judge('Comunidad Foral de Navarra', card('Navarra'), false)).toBe('right');
    expect(judge('Baleares', card('Islas Baleares'), false)).toBe('right');
    expect(judge('Región de Murcia', card('Murcia'), false)).toBe('right');
  });
  it('rejects a wrong or empty answer', () => {
    expect(judge('Lugo', card('Jaén'), false)).toBe('wrong');
    expect(judge('', card('Jaén'), false)).toBe('wrong');
    expect(judge('   ', card('Jaén'), false)).toBe('wrong');
  });
});

describe('hint', () => {
  it('shows the first letter and a gap per letter', () => {
    expect(hint('Jaén', 'pistas')).toBe('J _ _ _');
  });
  it('works word by word, short words whole', () => {
    expect(hint('Castilla y León', 'pistas')).toBe('C _ _ _ _ _ _ _   y   L _ _ _');
    expect(hint('A Coruña', 'pistas')).toBe('A   C _ _ _ _ _');
  });
  it('keeps hyphens', () => {
    expect(hint('Castilla-La Mancha', 'pistas')).toBe('C _ _ _ _ _ _ _ - L _   M _ _ _ _ _');
  });
  it('shows only the first letter at the next step', () => {
    expect(hint('Jaén', 'primera')).toBe('J…');
  });
});

describe('missingAccents', () => {
  it('points at the letters that need an accent', () => {
    expect(missingAccents('jaen', 'Jaén')).toEqual([2]);
    expect(missingAccents('Jaén', 'Jaén')).toEqual([]);
    expect(missingAccents('Malaga', 'Málaga')).toEqual([1]);
  });
});
