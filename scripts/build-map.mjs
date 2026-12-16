// Projects es-atlas (IGN data) once, at build time, into SVG path strings: src/map/shapes.json.
// The app ships these paths and no d3. Run with `npm run map` after changing anything here.
import { readFileSync, writeFileSync } from 'node:fs';
import { feature } from 'topojson-client';
import { geoPath } from 'd3-geo';
import * as d3Geo from 'd3-geo';
import { geoContains, geoCentroid } from 'd3-geo';
import * as d3Path from 'd3-path';
// The package's ES build uses extensionless imports Node can't resolve, and its UMD build is read as
// an ES module (no `exports`), so it falls back to a global `d3`: give it one, then load it.
globalThis.d3 = { ...d3Geo, ...d3Path };
await import('d3-composite-projections/d3-composite-projections.js');
const { geoConicConformalSpain } = globalThis.d3;

const topo = JSON.parse(readFileSync('node_modules/es-atlas/es/provinces.json', 'utf8'));
const provinces = feature(topo, topo.objects.provinces);
const regions = feature(topo, topo.objects.autonomous_regions);

// fitExtent doesn't fit this composite projection (Cataluña and Baleares fell off the edge), so keep
// its own scale and make the view box the real bounds of everything drawn, plus a margin.
const projection = geoConicConformalSpain();
const path = geoPath(projection).digits(1);
const [[bx0, by0], [bx1, by1]] = path.bounds(provinces);
const PAD = 10;
const VB = [Math.floor(bx0 - PAD), Math.floor(by0 - PAD), Math.ceil(bx1 - bx0 + 2 * PAD), Math.ceil(by1 - by0 + 2 * PAD)];
const W = VB[2];
const r1 = (n) => Math.round(n * 10) / 10;

function shape(f) {
  const [[x0, y0], [x1, y1]] = path.bounds(f);
  const [cx, cy] = path.centroid(f);
  const small = Math.max(x1 - x0, y1 - y0) < 0.025 * W;
  return { d: path(f), bbox: [x0, y0, x1, y1].map(r1), cx: r1(cx), cy: r1(cy), small };
}

const out = { viewBox: VB, provinces: {}, regions: {}, canariasBorder: projection.getCompositionBorders() };
// which comunidad each province lies in (tests check src/data/spain.ts against this)
// (the centroid of an island province can fall in the sea: then try the centroid of each of its polygons)
const points = (f) => [geoCentroid(f), ...(f.geometry.type === 'MultiPolygon'
  ? f.geometry.coordinates.map((c) => geoCentroid({ type: 'Polygon', coordinates: c })) : [])];
const regionOf = (f) => {
  for (const p of points(f)) {
    const r = regions.features.find((r) => r.id !== '20' && geoContains(r, p));
    if (r) return r.id;
  }
  return null;
};
for (const f of provinces.features) {
  if (f.id === '54') out.provinces.GI = { ...shape(f), region: null };
  else out.provinces[f.id] = { ...shape(f), region: regionOf(f) };
}
for (const f of regions.features) if (f.id !== '20') out.regions[f.id] = shape(f);
writeFileSync('src/map/shapes.json', JSON.stringify(out));
console.log(`map: ${Object.keys(out.provinces).length} provinces, ${Object.keys(out.regions).length} regions`);
