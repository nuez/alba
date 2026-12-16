import data from './shapes.json';

/** One projected map shape (scripts/build-map.mjs). bbox = [x0, y0, x1, y1] in VIEWBOX units. */
export interface Shape { d: string; bbox: [number, number, number, number]; cx: number; cy: number; small: boolean; region?: string | null }

/** [x, y, width, height]: the whole of Spain, Canarias in an inset at the bottom left. */
export const VIEWBOX = data.viewBox as [number, number, number, number];
/** Keyed by 2-digit INE code, '01'…'52'; Gibraltar under 'GI' (drawn grey, never asked). */
export const PROVINCE_SHAPES = data.provinces as unknown as Record<string, Shape>;
/** Keyed by es-atlas region id, '01'…'19'. */
export const REGION_SHAPES = data.regions as unknown as Record<string, Shape>;
/** The frame around the Canarias inset. */
export const CANARIAS_BORDER: string = data.canariasBorder;
