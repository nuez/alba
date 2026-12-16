import { h } from '../ui/dom';
import { mapView } from '../ui/mapView';
import { CARDS, comunidadById } from '../data/spain';
import type { Screen } from '../app';
import type { SessionResult } from './practice';

/** End of a session: what moved, what's newly coloured on her map (spec §5.5). */
export const summaryScreen: Screen = (root, app, r: SessionResult = { answered: 0, known: 0, mastered: [] }) => {
  const map = mapView();
  for (const c of CARDS) {
    if (c.kind !== 'province' || !app.state.progress[c.id]?.everMastered) continue;
    map.fill(c.shapes[0], comunidadById(c.comunidad).color);
    if (r.mastered.includes(c.name)) map.mark(c.shapes, 'lit');
  }
  root.append(h('div', { class: 'summary' },
    h('div', { class: 'map-wrap' }, map.el),
    h('div', { class: 'panel' },
      h('div', { class: 'kicker' }, 'Sesión terminada'),
      h('div', { class: 'q-title' }, r.answered ? `${r.answered} tarjetas` : 'Hasta la próxima'),
      h('p', { class: 'sub' }, `Te sabías ${r.known} de ${r.answered}`),
      r.mastered.length
        ? h('div', { class: 'new-mastered' }, h('div', { class: 'kicker' }, 'Nuevas en tu mapa'), h('p', {}, r.mastered.join(' · ')))
        : null,
      h('div', { class: 'row' },
        h('button', { class: 'big', onclick: () => app.go('practice') }, 'Seguir'),
        h('button', { class: 'ghost', onclick: () => app.go('home') }, 'Inicio')),
    ),
  ));
};
