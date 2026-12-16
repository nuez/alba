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
const master = (s: S, id: string) => { s.progress[id] = { step: 6, box: 2, due: 99999, everMastered: true, seen: true }; };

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

});
