import { describe, it, expect } from 'vitest';
import { mapView } from '../src/ui/mapView';
import { PROVINCE_SHAPES } from '../src/map/shapes';

const pathOf = (m: ReturnType<typeof mapView>, code: string) => m.el.querySelector(`path[data-code="${code}"]`) as SVGPathElement;

function ptr(el: Element, type: string, x: number, y: number, id = 1) {
  el.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: x, clientY: y, pointerId: id }));
}

describe('mapView', () => {
  it('draws every province, Gibraltar included', () => {
    const m = mapView();
    expect(m.el.querySelectorAll('path[data-code]')).toHaveLength(53);
  });
  it('reports a tap on a province', () => {
    const m = mapView();
    const got: string[] = [];
    m.onTap((c) => got.push(c));
    ptr(pathOf(m, '23'), 'pointerdown', 100, 100);
    ptr(pathOf(m, '23'), 'pointerup', 102, 101);
    expect(got).toEqual(['23']);
  });
  it('does not count a drag as a tap', () => {
    const m = mapView();
    const got: string[] = [];
    m.onTap((c) => got.push(c));
    ptr(pathOf(m, '23'), 'pointerdown', 100, 100);
    ptr(pathOf(m, '23'), 'pointermove', 130, 100);
    ptr(pathOf(m, '23'), 'pointerup', 130, 100);
    expect(got).toEqual([]);
  });
  it('does not count a two-finger pinch as a tap', () => {
    const m = mapView();
    const got: string[] = [];
    m.onTap((c) => got.push(c));
    ptr(pathOf(m, '23'), 'pointerdown', 100, 100, 1);
    ptr(pathOf(m, '23'), 'pointerdown', 150, 100, 2);
    ptr(pathOf(m, '23'), 'pointerup', 150, 100, 2);
    ptr(pathOf(m, '23'), 'pointerup', 100, 100, 1);
    expect(got).toEqual([]);
  });
  it('does not report a tap on Gibraltar', () => {
    const m = mapView();
    const got: string[] = [];
    m.onTap((c) => got.push(c));
    ptr(pathOf(m, 'GI'), 'pointerdown', 1, 1);
    ptr(pathOf(m, 'GI'), 'pointerup', 1, 1);
    expect(got).toEqual([]);
  });
  it('gives Ceuta and Melilla a larger tap area', () => {
    const m = mapView();
    const got: string[] = [];
    m.onTap((c) => got.push(c));
    const halo = m.el.querySelector('circle[data-code="51"]')!;
    expect(halo).toBeTruthy();
    ptr(halo, 'pointerdown', 5, 5);
    ptr(halo, 'pointerup', 5, 5);
    expect(got).toEqual(['51']);
  });
  it('zooms to the bounds of the given provinces', () => {
    const m = mapView();
    m.zoomTo(['15', '27', '32', '36'], false);
    const [x, y, w, h] = m.el.getAttribute('viewBox')!.split(' ').map(Number);
    for (const c of ['15', '27', '32', '36']) {
      const b = PROVINCE_SHAPES[c].bbox;
      expect(b[0]).toBeGreaterThanOrEqual(x);
      expect(b[1]).toBeGreaterThanOrEqual(y);
      expect(b[2]).toBeLessThanOrEqual(x + w);
      expect(b[3]).toBeLessThanOrEqual(y + h);
    }
    expect(w).toBeLessThan(691 * 0.6);
  });
  it('fills, marks and labels a province', () => {
    const m = mapView();
    m.fill('23', '#aabbcc');
    expect(['#aabbcc', 'rgb(170, 187, 204)']).toContain(pathOf(m, '23').style.fill);
    m.mark(['23'], 'lit');
    expect(pathOf(m, '23').classList.contains('lit')).toBe(true);
    m.mark(['23'], 'wrong');
    expect(pathOf(m, '23').classList.contains('lit')).toBe(false);
    expect(pathOf(m, '23').classList.contains('wrong')).toBe(true);
    m.clearMarks();
    expect(pathOf(m, '23').classList.contains('wrong')).toBe(false);
    m.label('23', 'Jaén');
    expect(m.el.querySelector('text')?.textContent).toBe('Jaén');
    m.label('23', null);
    expect(m.el.querySelector('text')).toBeNull();
  });
});
