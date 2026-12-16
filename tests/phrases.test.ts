import { describe, it, expect } from 'vitest';
import phrases from '../src/audio/phrases.json';
import { CARDS } from '../src/data/spain';
import { nameClip } from '../src/screens/practice';

const P = phrases as Record<string, string>;

describe('voice clips', () => {
  it('has every card name', () => {
    for (const c of CARDS) expect(P[nameClip(c.id)], c.id).toBe(c.name);
  });
  it('has the prompts the screens use', () => {
    expect(P.toca).toBe('Toca');
    expect(P.de_que_comunidad).toBe('¿De qué comunidad es?');
  });
});
