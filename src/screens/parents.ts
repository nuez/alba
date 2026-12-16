import { h } from '../ui/dom';
import { COMUNIDADES, CARDS } from '../data/spain';
import { newCard, isMastered } from '../learn/progress';
import { DECK_ORDER } from '../learn/session';
import { CONFIG } from '../config';
import { defaultState } from '../state/store';
import type { Screen } from '../app';

/** Parents' corner (spec §6.6): progress, switches, reset. Opened by holding the home corner 3 s. */
export const parentsScreen: Screen = (root, app) => {
  const s = app.state;
  const switchRow = (label: string, get: () => boolean, set: (v: boolean) => void) => {
    const input = h('input', { type: 'checkbox' }) as HTMLInputElement;
    input.checked = get();
    input.addEventListener('change', () => app.update(() => set(input.checked)));
    return h('label', { class: 'switch' }, input, h('span', {}, label));
  };
  const sizes = [20, 30, 40, 60];
  const sizeSel = h('select', {}, ...sizes.map((n) => h('option', { value: n, selected: s.settings.sessionCards === n }, `${n} tarjetas`))) as HTMLSelectElement;
  sizeSel.addEventListener('change', () => app.update((st) => { st.settings.sessionCards = Number(sizeSel.value); }));

  const cardRow = (id: string, name: string) => {
    const c = s.progress[id] ?? newCard();
    const sel = h('select', { class: 'step-sel' },
      h('option', { value: 'new', selected: !isMastered(c) && c.step === 0 }, 'Nueva'),
      h('option', { value: 'once', selected: !isMastered(c) && c.step >= 1 }, 'Una vez'),
      h('option', { value: 'known', selected: isMastered(c) }, isMastered(c) ? `Sabida (caja ${c.box + 1})` : 'Sabida'),
    ) as HTMLSelectElement;
    sel.addEventListener('change', () => app.update((st) => {
      const v = sel.value;
      const painted = st.progress[id]?.everMastered ?? false;
      if (v === 'new') st.progress[id] = { ...newCard(), everMastered: painted };
      else if (v === 'once') st.progress[id] = { ...newCard(), step: 1, seen: true, everMastered: painted };
      else st.progress[id] = { step: 2, box: 0, due: 0, everMastered: true, seen: true };
    }));
    return h('tr', {}, h('td', {}, name), h('td', {}, sel));
  };

  const confirmBox = h('div', { class: 'confirm', hidden: true },
    h('p', {}, 'Se borra todo el progreso de este dispositivo.'),
    h('button', { class: 'danger', onclick: () => { app.update((st) => Object.assign(st, defaultState())); app.go('home'); } }, 'Sí, empezar de cero'),
    h('button', { class: 'ghost', onclick: () => { confirmBox.hidden = true; } }, 'No'));

  root.append(h('div', { class: 'parents' },
    h('div', { class: 'parents-head' },
      h('button', { class: 'ghost', onclick: () => app.go('home') }, '← Volver'),
      h('h1', {}, 'Rincón de padres')),
    h('section', {},
      h('h2', {}, 'Ajustes'),
      switchRow('Exigir tildes (una tilde que falta cuenta como fallo)', () => s.settings.requireAccents, (v) => { s.settings.requireAccents = v; }),
      switchRow('Voz', () => s.settings.voice, (v) => { s.settings.voice = v; }),
      h('label', { class: 'switch' }, h('span', {}, 'Sesión: '), sizeSel, h('span', {}, ` o ${s.settings.sessionMinutes} minutos`)),
      h('p', { class: 'note' }, `Racha: ${s.streak} días · Récord del reto: ${s.retoBest}`),
    ),
    h('section', {},
      h('h2', {}, 'Progreso'),
      h('p', { class: 'note' }, `Tarjetas: se sabe una cuando dice «Me la sabía» ${CONFIG.knownInARow} veces seguidas. Una sabida vuelve a repaso tras ${CONFIG.leitnerDays.join(', ')} días.`),
      ...DECK_ORDER.map((id) => COMUNIDADES.find((c) => c.id === id)!).map((com) => h('details', {},
        h('summary', {}, com.name),
        h('table', {}, ...CARDS.filter((c) => c.comunidad === com.id).map((c) => cardRow(c.id, c.kind === 'comunidad' ? `${c.name} (comunidad)` : c.name))),
      )),
    ),
    h('section', {},
      h('h2', {}, 'Empezar de cero'),
      h('button', { class: 'danger', onclick: () => { confirmBox.hidden = false; } }, 'Borrar el progreso'),
      confirmBox,
    ),
    h('p', { class: 'credit' }, `Versión del ${__BUILD__}. Mapa: © Instituto Geográfico Nacional, vía es-atlas.`),
  ));
};
