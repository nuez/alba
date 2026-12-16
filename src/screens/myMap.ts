import { mapView, type MapView } from '../ui/mapView';
import { CARDS, COMUNIDADES, comunidadById } from '../data/spain';
import type { AppState } from '../state/store';

/** Her map: every province she has mastered in its comunidad's colour, finished comunidades outlined (spec §5.7). */
export function myMap(s: AppState): { map: MapView; done: number; total: number } {
  const map = mapView();
  const provinces = CARDS.filter((c) => c.kind === 'province');
  let done = 0;
  for (const c of provinces) {
    if (!s.progress[c.id]?.everMastered) continue;
    done++;
    map.fill(c.shapes[0], comunidadById(c.comunidad).color);
  }
  for (const com of COMUNIDADES) {
    const all = CARDS.filter((c) => c.comunidad === com.id).every((c) => s.progress[c.id]?.everMastered);
    map.outline(com.regionShape, all);
  }
  return { map, done, total: provinces.length };
}

