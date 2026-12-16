import { h } from './dom';

/** The app's own Spanish keyboard (spec §6.2): no Android keyboard over the map, no autocorrect. */
export interface Keyboard { el: HTMLElement; value(): string; clear(): void }

const ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'Ñ'],
  ['´', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'back'],
  ['-', 'space', 'enter'],
];
const ACCENTED: Record<string, string> = { A: 'Á', E: 'É', I: 'Í', O: 'Ó', U: 'Ú' };
const FACE: Record<string, string> = { back: '⌫', space: 'espacio', enter: '✓' };

export function keyboard(onChange: (text: string) => void, onEnter: () => void): Keyboard {
  let text = '';
  let accent = false;
  const accentKey = () => el.querySelector('[data-key="´"]')?.classList.toggle('on', accent);

  function press(k: string) {
    if (k === 'enter') return onEnter();
    if (k === '´') { accent = !accent; accentKey(); return; }
    if (k === 'back') text = text.slice(0, -1);
    else if (k === 'space') { if (text && !/[ -]$/.test(text)) text += ' '; }
    else if (k === '-') { if (text && !/[ -]$/.test(text)) text += '-'; }
    else {
      let ch = accent && ACCENTED[k] ? ACCENTED[k] : k;
      const startOfWord = !text || /[ -]$/.test(text);
      if (!startOfWord) ch = ch.toLowerCase();
      text += ch;
    }
    if (accent && k !== 'back') { accent = false; accentKey(); }
    onChange(text);
  }

  const el = h('div', { class: 'keyboard' }, ...ROWS.map((row) => h('div', { class: 'kb-row' }, ...row.map((k) => {
    const b = h('button', { class: `key key-${FACE[k] ? k : 'char'}`, 'data-key': k, type: 'button' }, FACE[k] ?? k);
    // act on touch-down: quicker, and the button never takes the focus
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); press(k); });
    return b;
  }))));

  return {
    el,
    value: () => text,
    clear() { text = ''; accent = false; accentKey(); },
  };
}
