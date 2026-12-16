import { describe, it, expect } from 'vitest';
import { COMUNIDADES, PROVINCES, CARDS, cardById } from '../src/data/spain';
import { TRICKS } from '../src/data/tricks';
import { PROVINCE_SHAPES, REGION_SHAPES } from '../src/map/shapes';

const byName = (n: string) => COMUNIDADES.find((c) => c.name === n)!;

describe('Spain data', () => {
  it('has the 50 provinces, INE codes 01–50', () => {
    expect(PROVINCES.map((p) => p.code).sort()).toEqual(Array.from({ length: 50 }, (_, i) => String(i + 1).padStart(2, '0')));
  });
  it('has 19 comunidades and ciudades autónomas', () => {
    expect(COMUNIDADES).toHaveLength(19);
  });
  it('makes 62 cards: 52 province-like, 10 comunidad', () => {
    expect(CARDS).toHaveLength(62);
    expect(CARDS.filter((c) => c.kind === 'comunidad')).toHaveLength(10);
    expect(new Set(CARDS.map((c) => c.id)).size).toBe(62);
    expect(cardById('p-51').name).toBe('Ceuta');
    expect(cardById('p-52').name).toBe('Melilla');
  });
  it('gives every card shapes that exist on the map', () => {
    for (const c of CARDS) for (const s of c.shapes) expect(PROVINCE_SHAPES[s], `${c.id} ${s}`).toBeTruthy();
    for (const c of COMUNIDADES) expect(REGION_SHAPES[c.regionShape], c.name).toBeTruthy();
  });
  it('puts each province in the comunidad the map puts it in', () => {
    for (const c of COMUNIDADES) {
      const onMap = Object.entries(PROVINCE_SHAPES).filter(([, s]) => s.region === c.regionShape).map(([k]) => k).sort();
      expect([...c.provinces].sort(), c.name).toEqual(onMap);
    }
  });
  it('has the right number of provinces per comunidad', () => {
    const counts: Record<string, number> = {
      'Andalucía': 8, 'Castilla y León': 9, 'Castilla-La Mancha': 5, 'Galicia': 4, 'Cataluña': 4, 'Aragón': 3,
      'País Vasco': 3, 'Comunidad Valenciana': 3, 'Canarias': 2, 'Extremadura': 2,
    };
    for (const [n, k] of Object.entries(counts)) expect(byName(n).provinces, n).toHaveLength(k);
  });
  it('opens the comunidades in the chunks of the spec', () => {
    const chunks: [number, string[]][] = [
      [1, ['Asturias', 'Cantabria', 'La Rioja', 'Navarra', 'Madrid', 'Murcia', 'Islas Baleares']],
      [2, ['Ceuta', 'Melilla']], [3, ['Canarias', 'Extremadura']],
      [4, ['Aragón', 'País Vasco', 'Comunidad Valenciana']], [5, ['Galicia', 'Cataluña']],
      [6, ['Castilla-La Mancha']], [7, ['Andalucía']], [8, ['Castilla y León']],
    ];
    for (const [k, names] of chunks) for (const n of names) expect(byName(n).chunk, n).toBe(k);
    for (const c of CARDS) expect(c.chunk).toBe(COMUNIDADES.find((x) => x.id === c.comunidad)!.chunk);
  });
  it('asks "¿De qué comunidad es?" only for provinces of a multi-province comunidad', () => {
    expect(cardById('p-23').followUp).toBe(true);
    expect(cardById('p-28').followUp).toBe(false);
    expect(cardById('p-51').followUp).toBe(false);
    expect(CARDS.filter((c) => c.followUp)).toHaveLength(43);
  });
  it('has a trick for every comunidad with more than one province', () => {
    for (const c of COMUNIDADES.filter((c) => c.provinces.length > 1)) expect(TRICKS[c.id], c.name).toBeTruthy();
  });
});
