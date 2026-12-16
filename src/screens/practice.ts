import { h, clear } from '../ui/dom';
import { mapView } from '../ui/mapView';
import { keyboard } from '../ui/keyboard';
import { say } from '../audio/speech';
import { CONFIG } from '../config';
import { cardById, comunidadById, type Card, type Comunidad } from '../data/spain';
import { TRICKS } from '../data/tricks';
import { judge, judgeDetail, missingAccents, type Verdict } from '../learn/match';
import { answer, isMastered, newCard } from '../learn/progress';
import { dayNumber } from '../learn/day';
import { startSession, take, again, requeue, listRoundsReady } from '../learn/session';
import { markPlayed } from '../state/store';
import { questionFor, isRightTap, comunidadOptions, type Question } from '../practice/question';
import type { Screen, App } from '../app';

/** What the summary shows (spec §5.5). */
export interface SessionResult { answered: number; stepsUp: number; mastered: string[] }

const LIST_EVERY = 8;
const RIGHT_PAUSE = 1100;
const ACCENT_PAUSE = 2200;

/** The clip with a card's name. */
export const nameClip = (cardId: string) => `nombre_${cardId}`;
/** The card that carries a comunidad's name: its own card, or its only province's. */
const comunidadCardId = (c: Comunidad) => (c.provinces.length > 1 ? `c-${c.id}` : `p-${c.provinces[0]}`);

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
  const session = startSession(s.progress, today, s.settings.openAll, now, size);
  const result: SessionResult = { answered: 0, stepsUp: 0, mastered: [] };
  const listsDone = new Set<string>();
  let sinceList = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const later = (fn: () => void, ms: number) => { clearTimeout(timer); timer = setTimeout(fn, ms); };

  const map = mapView();
  let onTap: ((code: string) => void) | null = null;
  map.onTap((code) => onTap?.(code));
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
    onTap = null;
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
  /** The hint word by word, so a long name wraps between words. */
  const hintEl = (text: string) => h('div', { class: 'hint' }, ...text.split('   ').map((w) => h('span', { class: 'hint-word' }, w)));

  // ---------- the flow
  function next() {
    clearTimeout(timer);
    progressBar();
    const elapsed = Date.now() - session.startedAt;
    if (session.done >= size || elapsed > s.settings.sessionMinutes * 60_000) return finish();
    if (sinceList >= LIST_EVERY) {
      const ready = listRoundsReady(s.progress).filter((id) => !listsDone.has(id))
        .sort((a, b) => (s.listRounds[a] ?? 0) - (s.listRounds[b] ?? 0));
      if (ready.length) { sinceList = 0; return showList(comunidadById(ready[0])); }
    }
    let id = take(session);
    if (!id) {
      // the queue ran dry before the session's size: top it up with what hasn't been seen enough
      const more = startSession(s.progress, today, s.settings.openAll, now, size).queue
        .filter((x) => (session.shown[x] ?? 0) < CONFIG.maxShowsPerSession);
      session.queue.push(...more);
      id = take(session);
    }
    if (!id) return finish();
    const card = cardById(id);
    ask(questionFor(card, s.progress[id] ?? newCard(), s.progress, rnd));
  }

  function finish() {
    clearTimeout(timer);
    app.go('summary', result);
  }

  /** Store the answer; returns the step it was on before. */
  function record(card: Card, correct: boolean): number {
    const before = s.progress[card.id] ?? newCard();
    const after = answer(before, correct, today);
    app.update((st) => {
      st.progress[card.id] = after;
      markPlayed(st, today);
    });
    session.done++;
    sinceList++;
    result.answered++;
    if (after.step > before.step || (isMastered(after) && !isMastered(before))) result.stepsUp++;
    if (after.everMastered && !before.everMastered) result.mastered.push(card.name);
    if (!correct) requeue(session, card.id, rnd);
    else if (!isMastered(after)) again(session, card.id, rnd);
    return isMastered(before) ? 6 : before.step;
  }

  // ---------- one question
  function ask(q: Question) {
    if (q.type === 'list' || q.type === 'whichComunidad') return;
    const card = q.card;
    const com = comunidadById(card.comunidad);
    const whole = (q.type === 'tap' || q.type === 'type') && q.whole;
    // no tint when she has to find it: for a one-province comunidad the tint would be the answer
    resetMap(com, !whole && q.type !== 'tap');
    map.zoomTo(whole ? 'spain' : com.provinces);
    const head = (kicker: string, title: Node | string) =>
      h('div', { class: 'q-head', 'data-card': card.id, 'data-q': q.type }, h('div', { class: 'kicker' }, kicker), h('div', { class: 'q-title' }, title));

    if (q.type === 'ver') {
      map.mark(card.shapes, 'lit');
      for (const code of card.shapes) label(code, card.kind === 'comunidad' ? cardById(`p-${code}`).name : card.name);
      show(
        head(card.kind === 'comunidad' ? 'Nueva comunidad' : 'Nueva', card.name),
        h('p', { class: 'sub' }, subtitle(card)),
        card.kind === 'comunidad' && h('p', { class: 'list-names' }, card.shapes.map((c) => cardById(`p-${c}`).name).join(' · ')),
        trickBox(card.comunidad),
        h('button', { class: 'big next', onclick: steady(() => { record(card, true); next(); }) }, 'Siguiente'),
      );
      say([nameClip(card.id)]);
      return;
    }

    if (q.type === 'tap') {
      if (q.whole) map.setPanZoom(true);
      show(
        head(q.whole ? 'Mapa mudo' : 'Señala', `Toca ${card.kind === 'comunidad' ? 'la comunidad ' : ''}${card.name}`),
        q.whole && h('p', { class: 'sub' }, 'Puedes acercar el mapa con dos dedos.'),
      );
      say(['toca', nameClip(card.id)]);
      onTap = (code) => {
        onTap = null;
        const ok = isRightTap(q, code);
        if (!ok) {
          map.mark([code], 'wrong');
          label(code, nameOf(code));
          // on the whole map the right one may be far away or off screen: bring both into view
          if (q.whole) map.zoomTo([code, ...card.shapes]);
        }
        settle(card, ok ? 'right' : 'wrong', q);
      };
      return;
    }

    map.mark(card.shapes, 'lit');

    if (q.type === 'choose') {
      const buttons = q.options.map((o) => h('button', { class: 'option', type: 'button' }, o));
      buttons.forEach((b) => b.addEventListener('click', () => {
        if (panel.classList.contains('answered')) return;
        panel.classList.add('answered');
        const ok = b.textContent === card.name;
        b.classList.add(ok ? 'right' : 'wrong');
        if (!ok) buttons.find((x) => x.textContent === card.name)?.classList.add('right');
        settle(card, ok ? 'right' : 'wrong', q);
      }));
      panel.classList.remove('answered');
      show(head('Elige', card.kind === 'comunidad' ? '¿Qué comunidad es?' : '¿Qué provincia es?'), h('div', { class: 'options' }, ...buttons));
      return;
    }

    // type
    const typed = h('div', { class: 'typed' }, h('span', { class: 'typed-text' }), h('span', { class: 'caret' }));
    let sent = false;
    const kb = keyboard((t) => { if (!sent) typed.firstChild!.textContent = t; }, () => {
      const said = kb.value();
      if (sent || !said.trim()) return;
      sent = true;
      kb.el.classList.add('done');
      const d = judgeDetail(said, card, s.settings.requireAccents);
      settle(card, d.verdict, q, said, d.meant);
    });
    show(
      head(q.whole ? 'Repaso' : 'Escribe', card.kind === 'comunidad' ? '¿Qué comunidad es?' : '¿Qué provincia es?'),
      q.hint && hintEl(q.hint),
      typed,
      kb.el,
    );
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

  /** After an answer: store it, show right or wrong, then move on. */
  function settle(card: Card, v: Verdict, q: Question, said?: string, meant = card.name) {
    const correct = v !== 'wrong';
    const wasStep = record(card, correct);
    progressBar();
    if (correct) {
      map.clearMarks();
      map.mark(card.shapes, 'right');
      for (const code of card.shapes) if (card.kind !== 'comunidad') label(code, card.name);
      const note = v === 'accents' && said
        ? h('p', { class: 'feedback accents' }, 'Bien, pero lleva tilde: ', withAccents(meant, missingAccents(said, meant)))
        : h('p', { class: 'feedback right' }, q.type === 'tap' ? card.name : '¡Bien!');
      feedback(note);
      say([nameClip(card.id)]);
      const follow = card.followUp && wasStep >= 2 && q.type !== 'ver' && rnd() < CONFIG.followUpChance;
      later(() => (follow ? askComunidad(card) : next()), v === 'accents' ? ACCENT_PAUSE : RIGHT_PAUSE);
      return;
    }
    map.mark(card.shapes, 'right');
    if (card.kind !== 'comunidad') for (const code of card.shapes) label(code, card.name);
    feedback(
      h('div', { class: 'feedback wrong' }, h('span', {}, 'Es '), h('strong', {}, card.name), h('span', { class: 'sub' }, ` · ${subtitle(card)}`)),
      trickBox(card.comunidad),
      h('button', { class: 'big next', onclick: steady(next) }, 'Vale'),
    );
    say([nameClip(card.id)]);
  }

  // ---------- "¿De qué comunidad es?"
  function askComunidad(card: Card) {
    const com = comunidadById(card.comunidad);
    const options = comunidadOptions(card, s.progress, rnd);
    const head = h('div', { class: 'q-head', 'data-card': card.id },
      h('div', { class: 'kicker' }, card.name), h('div', { class: 'q-title' }, '¿De qué comunidad es?'));
    say(['de_que_comunidad']);
    const done = (ok: boolean) => {
      map.zoomTo(com.provinces);
      for (const code of com.provinces) map.fill(code, `${com.color}66`);
      if (ok) {
        feedback(h('p', { class: 'feedback right' }, `¡Eso es! ${com.name}`));
        say([nameClip(comunidadCardId(com))]);
        later(next, RIGHT_PAUSE);
      } else {
        feedback(h('div', { class: 'feedback wrong' }, h('span', {}, 'Es de '), h('strong', {}, com.name)), h('button', { class: 'big next', onclick: steady(next) }, 'Vale'));
        say([nameClip(comunidadCardId(com))]);
      }
    };
    if (options) {
      const buttons = options.map((o) => h('button', { class: 'option', type: 'button' }, o));
      let answered = false;
      buttons.forEach((b) => b.addEventListener('click', () => {
        if (answered) return;
        answered = true;
        const ok = b.textContent === com.name;
        b.classList.add(ok ? 'right' : 'wrong');
        if (!ok) buttons.find((x) => x.textContent === com.name)?.classList.add('right');
        done(ok);
      }));
      show(head, h('div', { class: 'options', 'data-q': 'whichComunidad' }, ...buttons));
      return;
    }
    const typed = h('div', { class: 'typed' }, h('span', { class: 'typed-text' }), h('span', { class: 'caret' }));
    let sent = false;
    const kb = keyboard((t) => { if (!sent) typed.firstChild!.textContent = t; }, () => {
      if (sent || !kb.value().trim()) return;
      sent = true;
      kb.el.classList.add('done');
      done(judge(kb.value(), cardById(comunidadCardId(com)), s.settings.requireAccents) !== 'wrong');
    });
    show(head, typed, kb.el);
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
    const place = (code: string, given: boolean) => {
      left.splice(left.indexOf(code), 1);
      const slot = slots[filled++];
      slot.textContent = cardById(`p-${code}`).name;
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
      const hit = left.find((c) => judge(said, cardById(`p-${c}`), s.settings.requireAccents) !== 'wrong');
      kb.clear();
      typed.firstChild!.textContent = '';
      if (hit) { place(hit, false); say([nameClip(`p-${hit}`)]); }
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
        h('div', { class: 'kicker' }, 'Lista'), h('div', { class: 'q-title' }, `${com.name} tiene ${com.provinces.length} provincias`)),
      h('div', { class: 'slots' }, ...slots),
      chips,
      typed,
      kb.el,
    );
  }

  next();
  return () => clearTimeout(timer);
};
