import { svgEl } from './dom';
import { PROVINCE_SHAPES, REGION_SHAPES, VIEWBOX, CANARIAS_BORDER } from '../map/shapes';

type Box = [number, number, number, number]; // x, y, w, h

export type Mark = 'lit' | 'right' | 'wrong' | 'none';
const MARKS = ['lit', 'right', 'wrong'];

export interface MapView {
  el: SVGSVGElement;
  /** Province fill (null = blank paper). */
  fill(code: string, color: string | null): void;
  mark(codes: string[], how: Mark): void;
  clearMarks(): void;
  /** Bold outline around a comunidad (her map, once it is all mastered). */
  outline(regionShape: string, on: boolean): void;
  /** The view box to the bounds of these provinces plus a margin, or the whole of Spain. */
  zoomTo(codes: string[] | 'spain', animate?: boolean): void;
  /** A tap on a province: never a drag or a pinch. */
  onTap(fn: (code: string) => void): void;
  /** Pinch-zoom and drag (mapa mudo only). */
  setPanZoom(on: boolean): void;
  /** A name on the map, at the province's centre. */
  label(code: string, text: string | null): void;
}

const TAP_MOVE = 8;
const TAP_MS = 600;
const MARGIN = 0.12;

export function mapView(): MapView {
  const el = svgEl('svg', { class: 'map', viewBox: VIEWBOX.join(' '), preserveAspectRatio: 'xMidYMid meet' });
  const provinces = svgEl('g', { class: 'provinces' });
  const halos = svgEl('g', { class: 'halos' });
  const regions = svgEl('g', { class: 'regions' });
  const labels = svgEl('g', { class: 'labels' });
  const paths = new Map<string, SVGPathElement>();
  for (const [code, s] of Object.entries(PROVINCE_SHAPES)) {
    const p = svgEl('path', { d: s.d, 'data-code': code, class: code === 'GI' ? 'prov gib' : 'prov' });
    paths.set(code, p);
    provinces.append(p);
    // a bigger tap area for Ceuta and Melilla; none for Gibraltar, whose halo would cover Cádiz
    if (s.small && code !== 'GI') halos.append(svgEl('circle', { cx: s.cx, cy: s.cy, r: VIEWBOX[2] * 0.022, 'data-code': code, class: 'halo' }));
  }
  const outlines = new Map<string, SVGPathElement>();
  for (const [id, s] of Object.entries(REGION_SHAPES)) {
    const p = svgEl('path', { d: s.d, class: 'region' });
    outlines.set(id, p);
    regions.append(p);
  }
  // halos under the provinces: a real shape always wins, a halo only catches taps on the sea
  el.append(svgEl('path', { d: CANARIAS_BORDER, class: 'inset' }), halos, provinces, regions, labels);

  let view: Box = [...VIEWBOX];
  const setView = (b: Box) => { view = b; el.setAttribute('viewBox', b.map((n) => Math.round(n * 10) / 10).join(' ')); sizeLabels(); };
  const fontSize = () => Math.max(view[2] * 0.03, 3);
  const sizeLabels = () => labels.querySelectorAll('text').forEach((t) => {
    t.setAttribute('font-size', String(fontSize()));
    t.setAttribute('stroke-width', String(fontSize() * 0.25));
  });

  let anim = 0;
  function animateTo(to: Box) {
    const from = view;
    const t0 = performance.now();
    const my = ++anim;
    const stepFrame = (now: number) => {
      if (my !== anim) return;
      const k = Math.min(1, (now - t0) / 450);
      const e = 1 - Math.pow(1 - k, 3);
      setView(from.map((v, i) => v + (to[i] - v) * e) as Box);
      if (k < 1) requestAnimationFrame(stepFrame);
    };
    requestAnimationFrame(stepFrame);
  }

  // --- pointers: taps, and pinch/drag when pan-zoom is on
  let tapFn: ((code: string) => void) | null = null;
  let panZoom = false;
  const pts = new Map<number, { x: number; y: number }>();
  let down: { x: number; y: number; t: number; code: string | null; multi: boolean; moved: boolean } | null = null;
  let lastPinch: number | null = null;
  let lastMid: { x: number; y: number } | null = null;

  const codeOf = (t: EventTarget | null) => {
    const c = (t as Element | null)?.closest?.('[data-code]')?.getAttribute('data-code') ?? null;
    return c === 'GI' ? null : c;
  };
  /** Screen pixels → view box units. */
  const scale = () => {
    const r = el.getBoundingClientRect();
    return r.width && r.height ? Math.max(view[2] / r.width, view[3] / r.height) : 0;
  };
  const mid = () => {
    const [a, b] = [...pts.values()];
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) };
  };

  el.addEventListener('pointerdown', (e) => {
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 1) down = { x: e.clientX, y: e.clientY, t: Date.now(), code: codeOf(e.target), multi: false, moved: false };
    else if (down) down.multi = true;
    if (pts.size === 2) { const m = mid(); lastPinch = m.d; lastMid = m; }
  });
  el.addEventListener('pointermove', (e) => {
    const prev = pts.get(e.pointerId);
    if (!prev) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > TAP_MOVE) down.moved = true;
    if (!panZoom) return;
    const k = scale();
    if (!k) return;
    if (pts.size === 1 && down?.moved) {
      setView([view[0] - (e.clientX - prev.x) * k, view[1] - (e.clientY - prev.y) * k, view[2], view[3]]);
    } else if (pts.size === 2 && lastPinch && lastMid) {
      const m = mid();
      const z = Math.min(Math.max(lastPinch / (m.d || 1), 0.5), 2);
      const w = Math.min(Math.max(view[2] * z, VIEWBOX[2] * 0.12), VIEWBOX[2] * 1.2);
      const zz = w / view[2];
      const r = el.getBoundingClientRect();
      // keep the point between the fingers where it is
      const fx = view[0] + (m.x - r.left) * k, fy = view[1] + (m.y - r.top) * k;
      setView([fx - (fx - view[0]) * zz - (m.x - lastMid.x) * k, fy - (fy - view[1]) * zz - (m.y - lastMid.y) * k, view[2] * zz, view[3] * zz]);
      lastPinch = m.d;
      lastMid = m;
    }
  });
  const end = (e: PointerEvent, cancelled: boolean) => {
    if (!pts.delete(e.pointerId)) return;
    if (pts.size < 2) { lastPinch = null; lastMid = null; }
    if (pts.size > 0 || !down) return;
    const d = down;
    down = null;
    if (cancelled || d.multi || d.moved || Date.now() - d.t > TAP_MS || !d.code) return;
    tapFn?.(d.code);
  };
  el.addEventListener('pointerup', (e) => end(e, false));
  el.addEventListener('pointercancel', (e) => end(e, true));

  return {
    el,
    fill(code, color) {
      const p = paths.get(code);
      if (p) p.style.fill = color ?? '';
    },
    mark(codes, how) {
      for (const c of codes) {
        const p = paths.get(c);
        if (!p) continue;
        p.classList.remove(...MARKS);
        if (how !== 'none') p.classList.add(how);
        // a marked province is drawn last, so its outline isn't hidden under its neighbours
        if (how !== 'none') provinces.append(p);
      }
    },
    clearMarks() {
      for (const p of paths.values()) p.classList.remove(...MARKS);
    },
    outline(regionShape, on) {
      outlines.get(regionShape)?.classList.toggle('done', on);
    },
    zoomTo(codes, animate = true) {
      let to: Box;
      if (codes === 'spain') to = [...VIEWBOX];
      else {
        const bs = codes.map((c) => PROVINCE_SHAPES[c]?.bbox).filter(Boolean);
        if (!bs.length) return;
        const x0 = Math.min(...bs.map((b) => b[0])), y0 = Math.min(...bs.map((b) => b[1]));
        const x1 = Math.max(...bs.map((b) => b[2])), y1 = Math.max(...bs.map((b) => b[3]));
        // never closer than ~40 % of Spain: a province alone needs its neighbours for context
        const w = Math.max(x1 - x0, VIEWBOX[2] * 0.4), h = Math.max(y1 - y0, VIEWBOX[3] * 0.4);
        const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
        to = [cx - (w / 2) * (1 + MARGIN * 2), cy - (h / 2) * (1 + MARGIN * 2), w * (1 + MARGIN * 2), h * (1 + MARGIN * 2)];
        // stay over Spain: no half screen of empty sea above Asturias
        const [vx, vy, vw, vh] = VIEWBOX;
        to[0] = Math.min(Math.max(to[0], vx), vx + vw - to[2]);
        to[1] = Math.min(Math.max(to[1], vy), vy + vh - to[3]);
      }
      if (animate && typeof requestAnimationFrame === 'function') animateTo(to);
      else { anim++; setView(to); }
    },
    onTap(fn) { tapFn = fn; },
    setPanZoom(on) { panZoom = on; el.classList.toggle('pan-zoom', on); },
    label(code, text) {
      labels.querySelectorAll(`[data-for="${code}"]`).forEach((t) => t.remove());
      if (!text) return;
      const s = PROVINCE_SHAPES[code];
      if (!s) return;
      labels.append(svgEl('text', { x: s.cx, y: s.cy, 'data-for': code, 'text-anchor': 'middle', 'dominant-baseline': 'middle', class: 'label' }, text));
      sizeLabels();
    },
  };
}
