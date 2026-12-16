import { h, clear } from '../ui/dom';
import { mapView } from '../ui/mapView';
import { say } from '../audio/speech';
import { CONFIG } from '../config';
import { CARDS, comunidadById, type Card } from '../data/spain';
import { distractors } from '../practice/question';
import { nameClip } from './practice';
import type { Screen } from '../app';

/** 60 seconds, as many as she can, on cards she has mastered. Never changes her progress (spec §5.7). */
export const retoScreen: Screen = (root, app) => {
  const pool = CARDS.filter((c) => app.state.progress[c.id]?.everMastered);
  const map = mapView();
  const panel = h('div', { class: 'panel' });
  const clock = h('div', { class: 'clock' });
  const scoreEl = h('div', { class: 'score' });
  root.append(h('div', { class: 'practice reto' },
    h('div', { class: 'practice-top' },
      h('button', { class: 'ghost', onclick: () => app.go('home') }, '← Salir'), clock, scoreEl),
    h('div', { class: 'map-wrap' }, map.el), panel));

  let score = 0;
  let last = '';
  let answered = false;
  let wait: ReturnType<typeof setTimeout> | undefined;
  const ends = Date.now() + CONFIG.retoSeconds * 1000;
  let over = false;
  const tick = setInterval(() => {
    const left = Math.max(0, Math.ceil((ends - Date.now()) / 1000));
    clock.textContent = `${left} s`;
    if (left <= 0) end();
  }, 200);
  const shuffle = <T,>(xs: T[]) => xs.map((x) => [Math.random(), x] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const showScore = () => { scoreEl.textContent = `${score} bien`; };

  function nextQ() {
    if (over) return;
    let card: Card;
    do card = pool[Math.floor(Math.random() * pool.length)]; while (pool.length > 1 && card.id === last);
    last = card.id;
    answered = false;
    map.clearMarks();
    map.setPanZoom(false);
    clear(panel);
    if (Math.random() < 0.5) {
      // which one is lit?
      map.zoomTo(comunidadById(card.comunidad).provinces);
      map.mark(card.shapes, 'lit');
      const options = shuffle([card.name, ...distractors(card, 3)]);
      panel.append(h('div', { class: 'q-title' }, card.kind === 'comunidad' ? '¿Qué comunidad es?' : '¿Qué provincia es?'),
        h('div', { class: 'options' }, ...options.map((o) => h('button', { class: 'option', onclick: (e: Event) => {
          if (answered) return;
          const ok = o === card.name;
          (e.currentTarget as HTMLElement).classList.add(ok ? 'right' : 'wrong');
          done(ok);
        } }, o))));
    } else {
      map.zoomTo('spain', false);
      map.setPanZoom(true);
      panel.append(h('div', { class: 'q-title' }, `Toca ${card.name}`));
      say([nameClip(card.id)]);
      map.onTap((code) => {
        map.onTap(() => {});
        const ok = card.shapes.includes(code);
        map.mark(card.shapes, 'right');
        if (!ok) map.mark([code], 'wrong');
        done(ok);
      });
    }
  }
  /** Only the first answer to a question counts. */
  function done(ok: boolean) {
    if (over || answered) return;
    answered = true;
    if (ok) score++;
    showScore();
    clearTimeout(wait);
    wait = setTimeout(nextQ, ok ? 350 : 900);
  }
  function end() {
    if (over) return;
    over = true;
    clearInterval(tick);
    clearTimeout(wait);
    const best = app.state.retoBest;
    if (score > best) app.update((s) => { s.retoBest = score; });
    clear(panel);
    panel.append(
      h('div', { class: 'q-title' }, `${score} bien en ${CONFIG.retoSeconds} segundos`),
      h('p', { class: 'sub' }, score > best ? (best ? `¡Nuevo récord! Antes: ${best}` : '¡Tu primer récord!') : `Tu récord: ${best}`),
      h('div', { class: 'row' },
        h('button', { class: 'big', onclick: () => app.go('reto') }, 'Otra vez'),
        h('button', { class: 'ghost', onclick: () => app.go('home') }, 'Inicio')),
    );
  }
  showScore();
  if (!pool.length) { app.go('home'); return; }
  nextQ();
  return () => { over = true; clearInterval(tick); clearTimeout(wait); };
};
