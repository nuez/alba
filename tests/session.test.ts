import { describe, it, expect } from 'vitest';
import { newCard, type CardState, type Progress } from '../src/learn/progress';
import { startSession, requeue, again, listRoundsReady } from '../src/learn/session';
import { CARDS } from '../src/data/spain';

const fresh = (): Progress => Object.fromEntries(CARDS.map((c) => [c.id, newCard()]));
const set = (p: Progress, ids: string[], s: Partial<CardState>) => { for (const id of ids) p[id] = { ...newCard(), seen: true, ...s }; };
const chunk = (...n: number[]) => CARDS.filter((c) => n.includes(c.chunk)).map((c) => c.id);
const zero = () => 0;

describe('startSession', () => {
  it('starts a new player on the 7 single-province comunidades', () => {
    expect(startSession(fresh(), 100, false).queue.sort()).toEqual(['p-07', 'p-26', 'p-28', 'p-30', 'p-31', 'p-33', 'p-39']);
  });
  it('puts due reviews first, then cards on the ladder, lowest step first', () => {
    const p = fresh();
    set(p, chunk(1), { step: 5 });
    set(p, ['p-28'], { step: 6, box: 1, due: 99, everMastered: true });
    set(p, ['p-33'], { step: 3 });
    const q = startSession(p, 100, false).queue;
    expect(q[0]).toBe('p-28');
    expect(q[1]).toBe('p-33');
  });
  it('opens the next chunk when everything open is mastered and nothing is due', () => {
    const p = fresh();
    set(p, chunk(1, 2), { step: 6, box: 2, due: 200, everMastered: true });
    expect(startSession(p, 100, false).queue.sort()).toEqual(['c-canarias', 'c-extremadura', 'p-06', 'p-10', 'p-35', 'p-38']);
  });
  it('brings a comunidad card after its provinces', () => {
    const p = fresh();
    set(p, chunk(1, 2, 3, 4), { step: 6, box: 2, due: 200, everMastered: true });
    const q = startSession(p, 100, true).queue;
    expect(q.indexOf('p-32')).toBeGreaterThanOrEqual(0);
    expect(q.indexOf('c-galicia')).toBeGreaterThan(q.indexOf('p-32'));
  });
  it('serves the soonest reviews early when every card is mastered', () => {
    const p = fresh();
    set(p, CARDS.map((c) => c.id), { step: 6, box: 3, due: 300, everMastered: true });
    p['p-23'] = { ...p['p-23'], due: 150 };
    const q = startSession(p, 100, false).queue;
    expect(q.length).toBeGreaterThan(0);
    expect(q[0]).toBe('p-23');
  });
  it('stops at the session size', () => {
    expect(startSession(fresh(), 100, true).queue).toHaveLength(30);
  });
});

describe('requeue and again', () => {
  it('brings a wrong card back 3 to 5 cards later', () => {
    const s = { queue: ['a', 'b', 'c', 'd', 'e', 'f', 'g'], done: 0, startedAt: 0, shown: {} };
    requeue(s, 'x', zero);
    expect(s.queue.indexOf('x')).toBe(3);
    requeue(s, 'y', () => 0.99);
    expect(s.queue.indexOf('y')).toBe(5);
  });
  it('appends when the queue is short', () => {
    const s = { queue: ['a'], done: 0, startedAt: 0, shown: {} };
    requeue(s, 'x', zero);
    expect(s.queue).toEqual(['a', 'x']);
  });
  it('lets a right card on the ladder come back later, up to 3 times a session', () => {
    const s = { queue: Array.from({ length: 10 }, (_, i) => `q${i}`), done: 0, startedAt: 0, shown: { x: 1 } as Record<string, number> };
    again(s, 'x', zero);
    expect(s.queue.indexOf('x')).toBe(5);
    s.queue = s.queue.filter((q) => q !== 'x');
    s.shown.x = 3;
    again(s, 'x', zero);
    expect(s.queue).not.toContain('x');
  });
});

describe('listRoundsReady', () => {
  it('lists a comunidad once all its provinces reach Pistas', () => {
    const p = fresh();
    set(p, ['p-10', 'p-06'], { step: 3 });
    set(p, ['p-22', 'p-50'], { step: 4 });
    expect(listRoundsReady(p)).toEqual(['extremadura']);
  });
});
