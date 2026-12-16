import { describe, it, expect, vi, afterEach } from 'vitest';
import { createApp, type ScreenId, type Screen } from '../src/app';
import { practiceScreen } from '../src/screens/practice';
import { defaultState } from '../src/state/store';
import { DECK_ORDER } from '../src/learn/session';
import { CARDS } from '../src/data/spain';

afterEach(() => vi.useRealTimers());

type S = ReturnType<typeof defaultState>;
function start(setup?: (s: S) => void, rnd?: () => number) {
  vi.useFakeTimers();
  const root = document.createElement('div');
  document.body.append(root);
  const s = defaultState();
  setup?.(s);
  const stub: Screen = (r) => { r.append('stub'); };
  const screens = { home: stub, practice: practiceScreen, summary: stub, reto: stub, parents: stub } as Record<ScreenId, Screen>;
  const app = createApp(root, s, screens);
  app.go('practice', rnd ? { rnd } : undefined);
  return { root, app };
}
const shownCard = (root: HTMLElement) => root.querySelector('[data-card]')?.getAttribute('data-card');
const q = (root: HTMLElement) => root.querySelector('[data-q]')?.getAttribute('data-q');
const click = (el: Element | null) => (el as HTMLElement).click();
/** Turn the card over and grade it, waiting out the double-tap guard each time. */
function grade(root: HTMLElement, knew: boolean) {
  skipList(root);
  vi.advanceTimersByTime(400);
  click(root.querySelector('.flip'));
  vi.advanceTimersByTime(400);
  click(root.querySelector(knew ? '.knew' : '.didnt'));
}
const key = (root: HTMLElement, k: string) => root.querySelector(`[data-key="${k}"]`)!.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
/** Get through a spelling round by missing: two misses give a name. */
function skipList(root: HTMLElement) {
  for (let i = 0; i < 40 && q(root) === 'list' && !root.querySelector('.next'); i++) { key(root, 'X'); key(root, 'enter'); }
  if (q(root) === 'list') { vi.advanceTimersByTime(400); click(root.querySelector('.next')); }
}
/** Every card of the comunidades before `com` in the deck known, so the session starts at `com`. */
const knowUpTo = (s: S, com: string) => {
  const before = DECK_ORDER.slice(0, DECK_ORDER.indexOf(com));
  for (const c of CARDS.filter((c) => before.includes(c.comunidad))) s.progress[c.id] = { step: 2, box: 2, due: 99999, everMastered: true, seen: true };
};

describe('flashcards', () => {
  it('shows a new player the front of the first card: Canarias lit, no name', () => {
    const { root } = start();
    expect(shownCard(root)).toBe('c-canarias');
    expect(q(root)).toBe('front');
    expect(root.querySelector('.panel')!.textContent).not.toContain('Canarias');
    expect(root.querySelectorAll('path.lit').length).toBe(2);
    expect(root.querySelector('.knew')).toBeNull();
  });
  it('turns the card over: the name, and the two buttons', () => {
    const { root } = start();
    vi.advanceTimersByTime(400);
    click(root.querySelector('.flip'));
    expect(q(root)).toBe('back');
    expect(root.querySelector('.q-title')!.textContent).toBe('Canarias');
    expect(root.querySelector('.knew')!.textContent).toBe('Me la sabía');
    expect(root.querySelector('.didnt')!.textContent).toBe('No me la sabía');
  });
  it('ignores a second tap right after turning the card over', () => {
    const { root, app } = start();
    vi.advanceTimersByTime(400);
    click(root.querySelector('.flip'));
    click(root.querySelector('.knew'));
    expect(q(root)).toBe('back');
    expect(app.state.progress['c-canarias'].seen).toBe(false);
  });
  it('brings a card she didn\'t know back within 5 cards', () => {
    const { root } = start();
    grade(root, false);
    const later: string[] = [];
    for (let i = 0; i < 5; i++) {
      skipList(root);
      if (shownCard(root) === 'c-canarias') break;
      later.push(shownCard(root)!);
      grade(root, true);
    }
    expect(shownCard(root)).toBe('c-canarias');
    expect(later.length).toBeGreaterThanOrEqual(2);
  });
  it('knows a card she knew twice in a row in one session, and paints it', () => {
    const { root, app } = start(undefined, () => 0); // a card she knew comes back 5 cards later
    for (let i = 0; i < 12 && !app.state.progress['p-38']?.everMastered; i++) grade(root, true);
    expect(app.state.progress['p-38']).toMatchObject({ box: 0, everMastered: true });
  });
  it('starts on the provinces of the next comunidad once the ones before are known', () => {
    const { root } = start((s) => knowUpTo(s, 'galicia'));
    expect(shownCard(root)).toBe('c-galicia');
    grade(root, true);
    expect(shownCard(root)).toBe('p-15');
  });
});

describe('spelling round', () => {
  it('comes right after she has known each province of the comunidad once', () => {
    const { root } = start((s) => {
      knowUpTo(s, 'andalucia');
      for (const code of ['21', '41', '14', '23', '11', '29', '18', '04']) s.progress[`p-${code}`] = { step: 1, box: -1, due: 0, everMastered: false, seen: true };
    });
    expect(shownCard(root)).toBe('c-andalucia');
    grade(root, true);
    expect(q(root)).toBe('list');
  });
  it('takes a name typed without its tilde and shows the tilde', () => {
    const { root } = start((s) => {
      knowUpTo(s, 'andalucia');
      for (const code of ['21', '41', '14', '23', '11', '29', '18', '04']) s.progress[`p-${code}`] = { step: 1, box: -1, due: 0, everMastered: false, seen: true };
    });
    grade(root, true);
    for (const k of ['J', 'A', 'E', 'N', 'enter']) key(root, k);
    const slot = root.querySelector('.slot.found')!;
    expect(slot.textContent).toBe('Jaén');
    expect(slot.querySelector('b.accent')!.textContent).toBe('é');
  });
});
