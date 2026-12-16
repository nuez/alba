import { h } from '../ui/dom';
import { onLongPress } from '../ui/longpress';
import { CONFIG } from '../config';
import { myMap } from './myMap';
import { dayNumber } from '../learn/day';
import type { Screen } from '../app';

/** Only a streak that is still alive: today, or yesterday and she can keep it going today. */
function streakLine(streak: number, lastDay: number, today: number) {
  if (streak <= 0 || lastDay < today - 1) return null;
  if (streak === 1) return lastDay === today ? h('p', { class: 'streak' }, 'Hoy has practicado.') : null;
  return h('p', { class: 'streak' }, `${streak} días seguidos practicando.`);
}

export const homeScreen: Screen = (root, app) => {
  const s = app.state;
  const { map, done, total } = myMap(s);
  const retoOpen = done >= CONFIG.retoMinMastered;
  const door = h('div', { class: 'parents-door', 'aria-hidden': 'true' });
  onLongPress(door, 3000, () => app.go('parents'));

  const reto = h('button', { class: 'ghost reto-btn', onclick: () => app.go('reto') }, 'Reto de 60 segundos') as HTMLButtonElement;
  reto.disabled = !retoOpen;

  root.append(h('div', { class: 'home' },
    h('div', { class: 'map-wrap' }, map.el),
    h('div', { class: 'panel home-panel' },
      h('h1', { class: 'title' }, 'Mi mapa de España'),
      h('p', { class: 'count' }, h('strong', {}, `${done} de ${total}`), ' provincias pintadas'),
      h('div', { class: 'meter' }, h('div', { class: 'meter-fill', style: { width: `${(done / total) * 100}%` } })),
      streakLine(s.streak, s.lastDay, dayNumber(Date.now())),
      h('button', { class: 'big practice-btn', onclick: () => app.go('practice') }, done === 0 && !s.lastDay ? 'Empezar' : 'Practicar'),
      reto,
      !retoOpen && h('p', { class: 'note' }, `El reto se abre cuando tengas ${CONFIG.retoMinMastered} provincias pintadas.`),
      s.retoBest > 0 && h('p', { class: 'note' }, `Tu récord en el reto: ${s.retoBest}`),
    ),
    door,
  ));
};
