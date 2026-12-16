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
