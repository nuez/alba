import { describe, it, expect } from 'vitest';
import { PROVINCE_SHAPES, REGION_SHAPES, VIEWBOX, CANARIAS_BORDER } from '../src/map/shapes';

const codes = Array.from({ length: 52 }, (_, i) => String(i + 1).padStart(2, '0'));

describe('map shapes', () => {
  it('has the 50 provinces, Ceuta, Melilla and Gibraltar', () => {
    expect(Object.keys(PROVINCE_SHAPES).sort()).toEqual([...codes, 'GI'].sort());
  });
  it('has the 19 comunidades and ciudades autónomas, without Gibraltar', () => {
    expect(Object.keys(REGION_SHAPES).sort()).toEqual(codes.slice(0, 19));
  });
  it('keeps every shape inside the view box', () => {
    const [x, y, w, hgt] = VIEWBOX;
    for (const s of [...Object.values(PROVINCE_SHAPES), ...Object.values(REGION_SHAPES)]) {
      expect(s.d.length).toBeGreaterThan(10);
      expect(s.bbox[0]).toBeGreaterThanOrEqual(x);
      expect(s.bbox[1]).toBeGreaterThanOrEqual(y);
      expect(s.bbox[2]).toBeLessThanOrEqual(x + w);
      expect(s.bbox[3]).toBeLessThanOrEqual(y + hgt);
    }
  });
  it('puts Canarias in an inset at the bottom left', () => {
    const mainlandBottom = Math.max(...['11', '29', '04'].map((c) => PROVINCE_SHAPES[c].bbox[3]));
    const huelvaLeft = PROVINCE_SHAPES['21'].bbox[0];
    for (const c of ['35', '38']) {
      expect(PROVINCE_SHAPES[c].cy).toBeGreaterThan(mainlandBottom - 40);
      expect(PROVINCE_SHAPES[c].cx).toBeLessThan(huelvaLeft + 200);
    }
    expect(CANARIAS_BORDER.length).toBeGreaterThan(5);
  });
  it('marks Ceuta and Melilla as small (they need a bigger tap area)', () => {
    expect(PROVINCE_SHAPES['51'].small).toBe(true);
    expect(PROVINCE_SHAPES['52'].small).toBe(true);
    expect(PROVINCE_SHAPES['45'].small).toBe(false);
  });
});
