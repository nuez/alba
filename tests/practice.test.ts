import { describe, it, expect, vi, afterEach } from 'vitest';
import { createApp, type ScreenId, type Screen } from '../src/app';
import { practiceScreen } from '../src/screens/practice';
import { defaultState } from '../src/state/store';
import { CARDS, cardById } from '../src/data/spain';

afterEach(() => vi.useRealTimers());

function start(setup?: (s: ReturnType<typeof defaultState>) => void) {
  const root = document.createElement('div');
  document.body.append(root);
  const s = defaultState();
  setup?.(s);
  const stub: Screen = (r) => { r.append('stub'); };
  const screens = { home: stub, practice: practiceScreen, summary: stub, reto: stub, parents: stub } as Record<ScreenId, Screen>;
  const app = createApp(root, s, screens);
  app.go('practice');
  return { root, app };
}
const shownCard = (root: HTMLElement) => root.querySelector('[data-card]')?.getAttribute('data-card');
const click = (el: Element | null) => (el as HTMLElement).click();

describe('practice screen', () => {
  it('starts a new player on a Ver card for a single-province comunidad', () => {
    vi.useFakeTimers();
    const { root, app } = start();
    vi.advanceTimersByTime(400);
    const id = shownCard(root)!;
    expect(CARDS.filter((c) => c.chunk === 1).map((c) => c.id)).toContain(id);
    expect(root.querySelector('[data-q="ver"]')).toBeTruthy();
    click(root.querySelector('.next'));
    expect(app.state.progress[id].seen).toBe(true);
    expect(app.state.progress[id].step).toBe(1);
    expect(shownCard(root)).not.toBe(id);
  });
  it('brings a card answered wrongly back within 5 cards', () => {
    vi.useFakeTimers();
    const { root } = start((s) => {
      for (const c of CARDS.filter((c) => c.chunk === 1)) s.progress[c.id] = { ...s.progress[c.id], seen: true, step: 2 };
    });
    const first = shownCard(root)!;
    expect(root.querySelector('[data-q="choose"]')).toBeTruthy();
    const wrong = [...root.querySelectorAll('.option')].find((b) => b.textContent !== cardById(first).name)!;
    click(wrong);
    click(root.querySelector('.next'));
    const later: string[] = [];
    for (let i = 0; i < 5; i++) {
      const id = shownCard(root)!;
      later.push(id);
      if (id === first) break;
      const right = [...root.querySelectorAll('.option')].find((b) => b.textContent === cardById(id).name)!;
      click(right);
      vi.advanceTimersByTime(3000);
      const follow = root.querySelector('[data-q="whichComunidad"]');
      if (follow) { click(follow.querySelector('.option')); vi.advanceTimersByTime(3000); const n = root.querySelector('.next'); if (n) click(n); }
    }
    expect(later).toContain(first);
  });
});
