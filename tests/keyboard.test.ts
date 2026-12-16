import { describe, it, expect } from 'vitest';
import { keyboard } from '../src/ui/keyboard';

function press(kb: ReturnType<typeof keyboard>, ...keys: string[]) {
  for (const k of keys) {
    const b = kb.el.querySelector(`[data-key="${k}"]`) as HTMLElement;
    if (!b) throw new Error(`no key ${k}`);
    b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    b.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
  }
}

describe('keyboard', () => {
  it('types letters, capitalising the first one', () => {
    const kb = keyboard(() => {}, () => {});
    press(kb, 'L', 'U', 'G', 'O');
    expect(kb.value()).toBe('Lugo');
  });
  it('puts an accent on the next vowel after the accent key', () => {
    const kb = keyboard(() => {}, () => {});
    press(kb, 'J', 'A', '´', 'E', 'N');
    expect(kb.value()).toBe('Jaén');
  });
  it('has Ñ', () => {
    const kb = keyboard(() => {}, () => {});
    press(kb, 'A', 'space', 'C', 'O', 'R', 'U', 'Ñ', 'A');
    expect(kb.value()).toBe('A Coruña');
  });
  it('capitalises after a space or a hyphen', () => {
    const kb = keyboard(() => {}, () => {});
    press(kb, 'C', 'A', '-', 'L', 'A', 'space', 'M');
    expect(kb.value()).toBe('Ca-La M');
  });
  it('deletes one character', () => {
    const kb = keyboard(() => {}, () => {});
    press(kb, 'L', 'U', 'back');
    expect(kb.value()).toBe('L');
  });
  it('reports changes and enter', () => {
    const seen: string[] = [];
    let entered = 0;
    const kb = keyboard((t) => seen.push(t), () => entered++);
    press(kb, 'S', 'O', 'enter');
    expect(seen).toEqual(['S', 'So']);
    expect(entered).toBe(1);
    kb.clear();
    expect(kb.value()).toBe('');
  });
});

describe('typing on a real keyboard', () => {
  const type = (...keys: string[]) => { for (const key of keys) document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })); };
  function mounted(onEnter = () => {}) {
    const kb = keyboard(() => {}, onEnter);
    document.body.append(kb.el);
    return kb;
  }
  it('types letters, spaces and hyphens, capitalising each word', () => {
    const kb = mounted();
    type('l', 'a', 's', ' ', 'p', 'a', 'l', 'm', 'a', 's');
    expect(kb.value()).toBe('Las Palmas');
    kb.el.remove();
  });
  it('takes accented letters and ñ as typed, and Backspace', () => {
    const kb = mounted();
    type('j', 'a', 'e', 'Backspace', 'é', 'n');
    expect(kb.value()).toBe('Jaén');
    kb.clear();
    type('A', ' ', 'c', 'o', 'r', 'u', 'ñ', 'a');
    expect(kb.value()).toBe('A Coruña');
    kb.el.remove();
  });
  it('sends with Enter', () => {
    let sent = 0;
    const kb = mounted(() => { sent++; });
    type('Enter');
    expect(sent).toBe(1);
    kb.el.remove();
  });
  it('stops listening once the keyboard is off the page', () => {
    const kb = mounted();
    kb.el.remove();
    type('x');
    expect(kb.value()).toBe('');
  });
  it('leaves keys alone while she writes in a text box', () => {
    const kb = mounted();
    const area = document.createElement('textarea');
    document.body.append(area);
    area.dispatchEvent(new KeyboardEvent('keydown', { key: 'x', bubbles: true }));
    expect(kb.value()).toBe('');
    area.remove();
    kb.el.remove();
  });
});
