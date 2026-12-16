import { h, clear } from '../ui/dom';
import { mapView } from '../ui/mapView';
import { keyboard } from '../ui/keyboard';
import { say } from '../audio/speech';
import { CONFIG } from '../config';
import { cardById, comunidadById, type Card, type Comunidad } from '../data/spain';
import { TRICKS } from '../data/tricks';
import { judgeDetail, missingAccents } from '../learn/match';
import { answer, isMastered, newCard } from '../learn/progress';
import { dayNumber } from '../learn/day';
import { startSession, take, again, requeue, listRoundsReady } from '../learn/session';
import { markPlayed } from '../state/store';
import type { Screen, App } from '../app';

/** What the summary shows. */
export interface SessionResult { answered: number; known: number; mastered: string[] }

/** The clip with a card's name. */
export const nameClip = (cardId: string) => `nombre_${cardId}`;

export const trickFor = (app: App, comunidad: string) => app.state.ownTricks[comunidad] ?? TRICKS[comunidad] ?? '';

/** Accent letters highlighted: "Ja<b>é</b>n". */
function withAccents(name: string, idx: number[]): HTMLElement {
  return h('span', { class: 'word' }, ...Array.from(name, (ch, i) => (idx.includes(i) ? h('b', { class: 'accent' }, ch) : ch)));
}

function subtitle(card: Card): string {
  const com = comunidadById(card.comunidad);
  if (card.kind === 'comunidad') return `Comunidad autónoma con ${com.provinces.length} provincias`;
  if (com.id === 'ceuta' || com.id === 'melilla') return 'Ciudad autónoma';
  if (com.provinces.length === 1) return 'Comunidad autónoma con una sola provincia';
  return `Provincia de ${com.name}`;
}

export const practiceScreen: Screen = (root, app, params?: { rnd?: () => number }) => {
  const rnd = params?.rnd ?? Math.random;
  const s = app.state;
  const now = Date.now();
  const today = dayNumber(now);
  const size = s.settings.sessionCards;
  const session = startSession(s.progress, today, now, size);
  const result: SessionResult = { answered: 0, known: 0, mastered: [] };
  const listsDone = new Set<string>();
  /** Comunidades she has had a card of in this session: their spelling round may come. */
  const touched = new Set<string>();
  let timer: ReturnType<typeof setTimeout> | undefined;

  const map = mapView();
  let labelled: string[] = [];
  const label = (code: string, text: string) => { map.label(code, text); labelled.push(code); };

  const panel = h('div', { class: 'panel' });
  const bar = h('div', { class: 'bar-fill' });
  root.append(
    h('div', { class: 'practice' },
      h('div', { class: 'practice-top' },
        h('button', { class: 'ghost', onclick: () => finish() }, '← Terminar'),
        h('div', { class: 'bar' }, bar)),
      h('div', { class: 'map-wrap' }, map.el),
      panel),
  );
  const progressBar = () => { bar.style.width = `${Math.min(100, (session.done / size) * 100)}%`; };

  function resetMap(com: Comunidad | null, tint: boolean) {
    map.clearMarks();
    for (const c of labelled) map.label(c, null);
    labelled = [];
    map.setPanZoom(false);
    for (const c of Object.keys(s.progress)) if (c.startsWith('p-')) map.fill(c.slice(2), null);
    if (com && tint) for (const code of com.provinces) map.fill(code, `${com.color}66`);
  }

  function show(...children: (Node | string | null | false)[]) {
    clear(panel);
    panel.append(...children.filter(Boolean) as (Node | string)[]);
    renderedAt = Date.now();
  }
  /** A button press that came too soon after the panel changed is the second half of a double tap. */
  let renderedAt = 0;
  const steady = (fn: () => void) => () => { if (Date.now() - renderedAt >= 350) fn(); };
  /** Feedback goes where the keyboard was, so it's never pushed below the fold. */
  function feedback(...children: (Node | string | null | false)[]) {
    panel.querySelector('.keyboard')?.remove();
    const nodes = children.filter(Boolean) as (Node | string)[];
    panel.append(...nodes);
    renderedAt = Date.now();
    const last = panel.lastElementChild as HTMLElement | null;
    last?.scrollIntoView?.({ block: 'nearest' });
  }

  // ---------- the flow
  function next() {
    clearTimeout(timer);
    progressBar();
    const elapsed = Date.now() - session.startedAt;
    if (session.done >= size || elapsed > s.settings.sessionMinutes * 60_000) return finish();
    const list = listRoundsReady(s.progress).find((id) => touched.has(id) && !listsDone.has(id));
    if (list) return showList(comunidadById(list));
    let id = take(session);
    if (!id) {
      // the queue ran dry before the session's size: top it up with what hasn't been shown enough
      const more = startSession(s.progress, today, now, size).queue
        .filter((x) => (session.shown[x] ?? 0) < CONFIG.maxShowsPerSession);
      session.queue.push(...more);
      id = take(session);
    }
    if (!id) return finish();
    front(cardById(id));
  }

  function finish() {
    clearTimeout(timer);
    app.go('summary', result);
  }

  /** Store "Me la sabía" or "No me la sabía", and when the card comes back. */
  function record(card: Card, knew: boolean) {
    const before = s.progress[card.id] ?? newCard();
    const after = answer(before, knew, today);
    app.update((st) => {
      st.progress[card.id] = after;
      markPlayed(st, today);
    });
    session.done++;
    result.answered++;
    if (knew) result.known++;
    touched.add(card.comunidad);
    if (after.everMastered && !before.everMastered) result.mastered.push(card.name);
    if (!knew) requeue(session, card.id, rnd);
    else if (!isMastered(after)) again(session, card.id, rnd);
  }

  // ---------- one flashcard
  const head = (card: Card, side: 'front' | 'back', kicker: string, title: string) =>
    h('div', { class: 'q-head', 'data-card': card.id, 'data-q': side }, h('div', { class: 'kicker' }, kicker), h('div', { class: 'q-title' }, title));

  function question(card: Card): string {
    const com = comunidadById(card.comunidad);
    if (com.id === 'ceuta' || com.id === 'melilla') return '¿Qué ciudad autónoma es?';
    if (card.kind === 'comunidad' || com.provinces.length === 1) return '¿Qué comunidad es?';
    return '¿Qué provincia es?';
  }

  function front(card: Card) {
    const com = comunidadById(card.comunidad);
    const city = com.id === 'ceuta' || com.id === 'melilla';
    const wholeSpain = !city && (card.kind === 'comunidad' || com.provinces.length === 1);
    // a province sits in its comunidad's tint; a comunidad stands alone on the map of Spain
    resetMap(com, !wholeSpain);
    map.zoomTo(wholeSpain ? 'spain' : city ? card.shapes : com.provinces);
    map.mark(card.shapes, 'lit');
    const known = isMastered(s.progress[card.id] ?? newCard());
    show(
      head(card, 'front', known ? 'Repaso' : 'Tarjeta', question(card)),
      h('button', { class: 'big flip', onclick: steady(() => back(card)) }, 'Dar la vuelta'),
    );
  }

  function back(card: Card) {
    const com = comunidadById(card.comunidad);
    // turning the card over zooms in to its comunidad, so the names fit and its provinces show
    map.zoomTo(com.id === 'ceuta' || com.id === 'melilla' ? card.shapes : com.provinces);
    if (card.kind === 'comunidad') for (const code of card.shapes) label(code, nameOf(code));
    else for (const code of card.shapes) label(code, card.name);
    const grade = (knew: boolean) => steady(() => { record(card, knew); next(); });
    show(
      head(card, 'back', subtitle(card), card.name),
      card.kind === 'comunidad' && h('p', { class: 'list-names' }, card.shapes.map(nameOf).join(' · ')),
      trickBox(card.comunidad),
      h('div', { class: 'grade' },
        h('button', { class: 'big didnt', type: 'button', onclick: grade(false) }, 'No me la sabía'),
        h('button', { class: 'big knew', type: 'button', onclick: grade(true) }, 'Me la sabía')),
    );
    say([nameClip(card.id)]);
  }

  const nameOf = (code: string) => (cardById(`p-${code}`)?.name ?? '');

  function trickBox(comunidad: string): HTMLElement {
    const text = trickFor(app, comunidad);
    const box = h('div', { class: 'trick' }, h('span', { class: 'trick-label' }, 'Truco'), h('span', { class: 'trick-text' }, text));
    const edit = h('button', { class: 'link', type: 'button' }, app.state.ownTricks[comunidad] ? 'Cambiar mi truco' : 'Escribir mi truco');
    edit.addEventListener('click', () => {
      const area = h('textarea', { class: 'trick-input', rows: 3, maxlength: 200 }) as HTMLTextAreaElement;
      area.value = app.state.ownTricks[comunidad] ?? '';
      const saveBtn = h('button', { class: 'small', type: 'button', onclick: () => {
        const v = area.value.trim();
        app.update((st) => { if (v) st.ownTricks[comunidad] = v; else delete st.ownTricks[comunidad]; });
        box.replaceWith(trickBox(comunidad));
      } }, 'Guardar');
      clear(box);
      box.append(h('span', { class: 'trick-label' }, 'Mi truco'), area, saveBtn);
      area.focus();
    });
    box.append(edit);
    return box;
  }

  // ---------- "Lista": all the provinces of a comunidad (spec §5.3)
  function showList(com: Comunidad) {
    listsDone.add(com.id);
    resetMap(com, true);
    map.zoomTo(com.provinces);
    const shownFirst = (s.listRounds[com.id] ?? 0) < 2;
    const left = [...com.provinces];
    const slots = com.provinces.map(() => h('div', { class: 'slot' }));
    let filled = 0;
    let misses = 0;
    const chips = h('div', { class: 'chips' });
    const drawChips = () => {
      clear(chips);
      if (shownFirst) chips.append(...left.map((c) => h('span', { class: 'chip' }, cardById(`p-${c}`).name[0])));
    };
    /** `spelled`: the name she meant with its missing tilde shown — it counts, but she sees where it goes. */
    const place = (code: string, given: boolean, spelled?: HTMLElement) => {
      left.splice(left.indexOf(code), 1);
      const slot = slots[filled++];
      if (spelled) slot.append(spelled);
      else slot.textContent = cardById(`p-${code}`).name;
      slot.classList.add(given ? 'given' : 'found');
      map.mark([code], given ? 'lit' : 'right');
      label(code, cardById(`p-${code}`).name);
      misses = 0;
      drawChips();
    };
    const typed = h('div', { class: 'typed' }, h('span', { class: 'typed-text' }), h('span', { class: 'caret' }));
    const kb = keyboard((t) => { typed.firstChild!.textContent = t; }, () => {
      const said = kb.value();
      if (!said.trim()) return;
      const hit = left.find((c) => judgeDetail(said, cardById(`p-${c}`), s.settings.requireAccents).verdict !== 'wrong');
      kb.clear();
      typed.firstChild!.textContent = '';
      if (hit) {
        const d = judgeDetail(said, cardById(`p-${hit}`), s.settings.requireAccents);
        place(hit, false, d.verdict === 'accents' ? withAccents(d.meant, missingAccents(said, d.meant)) : undefined);
        say([nameClip(`p-${hit}`)]);
      }
      else {
        misses++;
        typed.classList.add('shake');
        setTimeout(() => typed.classList.remove('shake'), 400);
        if (misses >= 2) place(left[0], true);
      }
      if (!left.length) {
        app.update((st) => { st.listRounds[com.id] = (st.listRounds[com.id] ?? 0) + 1; });
        kb.el.remove();
        typed.remove();
        feedback(h('p', { class: 'feedback right' }, '¡Lista completa!'), h('button', { class: 'big next', onclick: steady(next) }, 'Siguiente'));
      }
    });
    drawChips();
    show(
      h('div', { class: 'q-head', 'data-q': 'list', 'data-card': `list-${com.id}` },
        h('div', { class: 'kicker' }, 'Escribe la lista'), h('div', { class: 'q-title' }, `${com.name} tiene ${com.provinces.length} provincias`)),
      h('div', { class: 'slots' }, ...slots),
      chips,
      typed,
      kb.el,
    );
  }

  next();
  return () => clearTimeout(timer);
};
