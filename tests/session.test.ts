import { describe, it, expect } from 'vitest';
import { newCard, type CardState, type Progress } from '../src/learn/progress';
import { startSession, requeue, again, listRoundsReady } from '../src/learn/session';
import { CARDS } from '../src/data/spain';

const fresh = (): Progress => Object.fromEntries(CARDS.map((c) => [c.id, newCard()]));
const set = (p: Progress, ids: string[], s: Partial<CardState>) => { for (const id of ids) p[id] = { ...newCard(), seen: true, ...s }; };
const zero = () => 0;

describe('startSession', () => {
  it('starts a new player on Canarias: the comunidad card first, then its provinces', () => {
    expect(startSession(fresh(), 100).queue.slice(0, 4)).toEqual(['c-canarias', 'p-38', 'p-35', 'p-33']);
  });
  it('goes through the deck one comunidad at a time, big and single-province ones interleaved', () => {
    const q = startSession(fresh(), 100, 0, 999).queue;
    const firstOf = (com: string) => q.findIndex((id) => CARDS.find((c) => c.id === id)!.comunidad === com);
    const order = ['canarias', 'asturias', 'extremadura', 'cantabria', 'aragon', 'rioja', 'paisvasco', 'navarra', 'valenciana',
      'madrid', 'cataluna', 'murcia', 'galicia', 'baleares', 'clm', 'ceuta', 'andalucia', 'melilla', 'cyl'];
    expect(order.map(firstOf)).toEqual([...order.map(firstOf)].sort((a, b) => a - b));
    expect(q).toHaveLength(CARDS.length);
  });
  it('puts due reviews first, soonest first, and leaves out known cards that are not due', () => {
    const p = fresh();
    set(p, ['p-28'], { box: 1, due: 99, everMastered: true });
    set(p, ['p-23'], { box: 1, due: 98, everMastered: true });
    set(p, ['p-38'], { box: 2, due: 200, everMastered: true });
    const q = startSession(p, 100).queue;
    expect(q.slice(0, 3)).toEqual(['p-23', 'p-28', 'c-canarias']);
    expect(q).not.toContain('p-38');
  });
  it('serves the soonest reviews early when every card is known', () => {
    const p = fresh();
    set(p, CARDS.map((c) => c.id), { box: 3, due: 300, everMastered: true });
    p['p-23'] = { ...p['p-23'], due: 150 };
    const q = startSession(p, 100).queue;
    expect(q[0]).toBe('p-23');
  });
  it('stops at the session size', () => {
    expect(startSession(fresh(), 100, 0, 40).queue).toHaveLength(40);
  });
});

describe('requeue and again', () => {
  it('brings a wrong card back 3 to 5 cards later', () => {
    const s = { queue: ['a', 'b', 'c', 'd', 'e', 'f', 'g'], done: 0, startedAt: 0, shown: {} };
    requeue(s, 'x', zero);
    expect(s.queue.indexOf('x')).toBe(2);
    requeue(s, 'y', () => 0.99);
    expect(s.queue.indexOf('y')).toBe(4);
  });
  it('appends when the queue is short', () => {
    const s = { queue: ['a'], done: 0, startedAt: 0, shown: {} };
    requeue(s, 'x', zero);
    expect(s.queue).toEqual(['a', 'x']);
  });
  it('lets a card she knew once come back later, up to 4 times a session', () => {
    const s = { queue: Array.from({ length: 10 }, (_, i) => `q${i}`), done: 0, startedAt: 0, shown: { x: 1 } as Record<string, number> };
    again(s, 'x', zero);
    expect(s.queue.indexOf('x')).toBe(5);
    s.queue = s.queue.filter((q) => q !== 'x');
    s.shown.x = 4;
    again(s, 'x', zero);
    expect(s.queue).not.toContain('x');
  });
});

describe('listRoundsReady', () => {
  it('lists a comunidad once she has known each of its provinces at least once', () => {
    const p = fresh();
    set(p, ['p-10'], { step: 1 });
    set(p, ['p-06'], { box: 0, due: 200, everMastered: true });
    set(p, ['p-22', 'p-50'], { step: 1 });
    expect(listRoundsReady(p)).toEqual(['extremadura']);
  });
});
