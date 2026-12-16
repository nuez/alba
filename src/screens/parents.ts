import { h } from '../ui/dom';
import { COMUNIDADES, CARDS } from '../data/spain';
import { STEP_NAMES, newCard, isMastered, type Step } from '../learn/progress';
import { openChunks } from '../learn/progress';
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
  const sizes = [15, 20, 30, 40];
  const sizeSel = h('select', {}, ...sizes.map((n) => h('option', { value: n, selected: s.settings.sessionCards === n }, `${n} tarjetas`))) as HTMLSelectElement;
  sizeSel.addEventListener('change', () => app.update((st) => { st.settings.sessionCards = Number(sizeSel.value); }));

  const open = openChunks(s.progress, s.settings.openAll);
  const cardRow = (id: string, name: string) => {
    const c = s.progress[id] ?? newCard();
    const sel = h('select', { class: 'step-sel' },
      h('option', { value: '-1', selected: !c.seen }, 'Nueva'),
      ...([0, 1, 2, 3, 4, 5, 6] as Step[]).map((k) => h('option', { value: k, selected: c.seen && !isMastered(c) && c.step === k }, STEP_NAMES[k])),
      h('option', { value: 'm', selected: isMastered(c) }, isMastered(c) ? `Dominada (caja ${c.box + 1})` : 'Dominada'),
    ) as HTMLSelectElement;
    sel.addEventListener('change', () => app.update((st) => {
      const v = sel.value;
      if (v === '-1') st.progress[id] = newCard();
      else if (v === 'm') st.progress[id] = { step: 6, box: 0, due: 0, everMastered: true, seen: true };
      else st.progress[id] = { ...newCard(), step: Number(v) as Step, seen: true, everMastered: st.progress[id]?.everMastered ?? false };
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
      switchRow('Abrir todas las comunidades a la vez', () => s.settings.openAll, (v) => { s.settings.openAll = v; }),
      h('label', { class: 'switch' }, h('span', {}, 'Sesión: '), sizeSel, h('span', {}, ` o ${s.settings.sessionMinutes} minutos`)),
      h('p', { class: 'note' }, `Racha: ${s.streak} días · Récord del reto: ${s.retoBest} · Abiertas: grupos 1 a ${open} de 8`),
    ),
    h('section', {},
      h('h2', {}, 'Progreso'),
      h('p', { class: 'note' }, `Pasos: ${Object.values(STEP_NAMES).join(' → ')} → Dominada. Una dominada vuelve a repaso tras ${CONFIG.leitnerDays.join(', ')} días.`),
      ...COMUNIDADES.slice().sort((a, b) => a.chunk - b.chunk).map((com) => h('details', {},
        h('summary', {}, `${com.name} (grupo ${com.chunk})`),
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
