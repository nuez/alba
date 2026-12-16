import { describe, it, expect, vi, afterEach } from 'vitest';
import { createApp, type ScreenId, type Screen } from '../src/app';
import { homeScreen } from '../src/screens/home';
import { defaultState } from '../src/state/store';
import { CARDS } from '../src/data/spain';

afterEach(() => vi.useRealTimers());

function start(setup?: (s: ReturnType<typeof defaultState>) => void) {
  const root = document.createElement('div');
  const s = defaultState();
  setup?.(s);
  const went: string[] = [];
  const stub = (id: string): Screen => () => { went.push(id); };
  const screens = { home: homeScreen, practice: stub('practice'), summary: stub('summary'), reto: stub('reto'), parents: stub('parents') } as Record<ScreenId, Screen>;
  const app = createApp(root, s, screens);
  app.go('home');
  return { root, went };
}
const path = (root: HTMLElement, code: string) => root.querySelector(`path[data-code="${code}"]`) as SVGPathElement;
const master = (s: ReturnType<typeof defaultState>, id: string) => { s.progress[id] = { step: 6, box: 0, due: 0, everMastered: true, seen: true }; };

describe('home', () => {
  it('colours only the provinces she has mastered', () => {
    const { root } = start((s) => master(s, 'p-23'));
    expect(path(root, '23').style.fill).not.toBe('');
    expect(path(root, '18').style.fill).toBe('');
    expect(root.textContent).toContain('1 de 52');
  });
  it('keeps the Reto closed until 10 cards are mastered', () => {
    const few = start((s) => { for (const c of CARDS.slice(0, 9)) master(s, c.id); });
    expect((few.root.querySelector('.reto-btn') as HTMLButtonElement).disabled).toBe(true);
    const many = start((s) => { for (const c of CARDS.slice(0, 10)) master(s, c.id); });
    expect((many.root.querySelector('.reto-btn') as HTMLButtonElement).disabled).toBe(false);
  });
  it('opens the parents corner after holding the corner 3 seconds', () => {
    vi.useFakeTimers();
    const { root, went } = start();
    root.querySelector('.parents-door')!.dispatchEvent(new PointerEvent('pointerdown'));
    vi.advanceTimersByTime(3100);
    expect(went).toContain('parents');
  });
  it('starts practice', () => {
    const { root, went } = start();
    (root.querySelector('.practice-btn') as HTMLElement).click();
    expect(went).toEqual(['practice']);
  });
});
