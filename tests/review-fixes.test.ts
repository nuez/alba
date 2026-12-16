import { describe, it, expect, vi, afterEach } from 'vitest';
import { createApp, type ScreenId, type Screen } from '../src/app';
import { practiceScreen } from '../src/screens/practice';
import { homeScreen } from '../src/screens/home';
import { retoScreen } from '../src/screens/reto';
import { defaultState } from '../src/state/store';
import { mapView } from '../src/ui/mapView';
import { judgeDetail } from '../src/learn/match';
import { cardById, CARDS } from '../src/data/spain';
import { dayNumber } from '../src/learn/day';
import { PROVINCE_SHAPES } from '../src/map/shapes';

afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

type S = ReturnType<typeof defaultState>;
function start(screen: ScreenId, setup?: (s: S) => void) {
  const root = document.createElement('div');
  document.body.append(root);
  const s = defaultState();
  setup?.(s);
  const stub: Screen = (r) => { r.append('stub'); };
  const screens = { home: homeScreen, practice: practiceScreen, summary: stub, reto: retoScreen, parents: stub } as Record<ScreenId, Screen>;
  const app = createApp(root, s, screens);
  app.go(screen);
  return { root, app };
}
const press = (root: HTMLElement, keys: string[]) => {
  for (const k of keys) root.querySelector(`[data-key="${k}"]`)!.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
};
const master = (s: S, id: string) => { s.progress[id] = { step: 6, box: 2, due: 99999, everMastered: true, seen: true }; };
const ptr = (el: Element, type: string, id = 1) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: 1, clientY: 1, pointerId: id }));

describe('review fixes', () => {
  it('Reto counts only the first answer to a question', () => {
    vi.useFakeTimers();
    vi.spyOn(Math, 'random').mockReturnValue(0.1); // the "which one is lit?" kind of question
    const { root, app } = start('reto', (s) => { for (const c of CARDS.slice(0, 12)) master(s, c.id); });
    const opts = [...root.querySelectorAll('.option')] as HTMLElement[];
    expect(opts.length).toBe(4);
    const lit = [...root.querySelectorAll('path.lit')].map((p) => p.getAttribute('data-code'));
    const right = CARDS.find((c) => c.shapes[0] === lit[0] && c.kind === 'province')!.name;
    opts.find((o) => o.textContent !== right)!.click();
    opts.find((o) => o.textContent === right)!.click();
    expect(root.querySelector('.score')!.textContent).toBe('0 bien');
    void app;
  });

  it('gives Gibraltar no tap halo and draws halos under the provinces', () => {
    const m = mapView();
    expect(m.el.querySelector('circle[data-code="GI"]')).toBeNull();
    const groups = [...m.el.children].map((g) => g.getAttribute('class'));
    expect(groups.indexOf('halos')).toBeLessThan(groups.indexOf('provinces'));
  });

  it('lets a long Pistas hint wrap between words', () => {
    const { root } = start('practice', (s) => {
      for (const c of CARDS) master(s, c.id);
      s.progress['p-38'] = { step: 3, box: -1, due: 0, everMastered: false, seen: true };
    });
    const words = root.querySelectorAll('.hint .hint-word');
    expect(words.length).toBe(4);
  });

  it('puts the wrong-answer feedback where the keyboard was', () => {
    const { root } = start('practice', (s) => {
      for (const c of CARDS) master(s, c.id);
      s.progress['p-23'] = { step: 5, box: -1, due: 0, everMastered: false, seen: true };
    });
    press(root, ['L', 'U', 'G', 'O', 'enter']);
    expect(root.querySelector('.keyboard')).toBeNull();
    expect(root.querySelector('.next')).toBeTruthy();
    expect(root.querySelector('.feedback.wrong')).toBeTruthy();
  });

  it('shows the streak only when it is still alive', () => {
    const today = dayNumber(Date.now());
    const stale = start('home', (s) => { s.streak = 5; s.lastDay = today - 3; });
    expect(stale.root.textContent).not.toContain('5 días');
    expect(stale.root.textContent).not.toContain('Hoy has practicado');
    const yesterday = start('home', (s) => { s.streak = 5; s.lastDay = today - 1; });
    expect(yesterday.root.textContent).toContain('5 días seguidos');
  });

  it('names the spelling she meant when only an accent is missing', () => {
    expect(judgeDetail('Lerida', cardById('p-25'), false)).toEqual({ verdict: 'accents', meant: 'Lérida' });
    expect(judgeDetail('jaen', cardById('p-23'), false)).toEqual({ verdict: 'accents', meant: 'Jaén' });
    expect(judgeDetail('Jaén', cardById('p-23'), false)).toEqual({ verdict: 'right', meant: 'Jaén' });
  });

  it('ignores a second tap on Siguiente right after the card appears', () => {
    vi.useFakeTimers();
    const { root } = start('practice');
    const first = root.querySelector('[data-card]')!.getAttribute('data-card');
    vi.advanceTimersByTime(400);
    (root.querySelector('.next') as HTMLElement).click();
    const second = root.querySelector('[data-card]')!.getAttribute('data-card');
    (root.querySelector('.next') as HTMLElement).click();
    expect(second).not.toBe(first);
    expect(root.querySelector('[data-card]')!.getAttribute('data-card')).toBe(second);
  });

  it('shows the right province after a wrong tap on the whole map', async () => {
    const { root } = start('practice', (s) => {
      for (const c of CARDS) master(s, c.id);
      s.progress['p-23'] = { step: 6, box: -1, due: 0, everMastered: false, seen: true };
    });
    const wrong = root.querySelector('path[data-code="15"]')!;
    ptr(wrong, 'pointerdown');
    ptr(wrong, 'pointerup');
    await new Promise((r) => setTimeout(r, 700)); // the zoom animates
    const [x, y, w, h] = root.querySelector('svg.map')!.getAttribute('viewBox')!.split(' ').map(Number);
    const b = PROVINCE_SHAPES['23'].bbox;
    expect(b[0] >= x && b[2] <= x + w && b[1] >= y && b[3] <= y + h).toBe(true);
    expect(w).toBeLessThan(691);
  });
});
