/**
 * The comunidades autónomas and provincias of Spain, and the 62 cards Alba learns (spec §5.1, §6.4).
 * Province codes are INE codes, the keys of PROVINCE_SHAPES. Names are the official forms used in
 * current textbooks; `alts` are other names accepted as right (older Castilian forms, long names).
 */

export interface Comunidad {
  id: string;
  /** The name she types. */
  name: string;
  alts: string[];
  /** Felt-tip colour on her map once mastered; neighbours differ. */
  color: string;
  /** es-atlas region id: the key in REGION_SHAPES. */
  regionShape: string;
  /** INE codes, roughly north-west to south-east (the order the tricks use). */
  provinces: string[];
  /** When it opens: 1 first … 8 last. */
  chunk: number;
}

export interface Province { code: string; name: string; alts: string[]; comunidad: string }

export type CardKind = 'province' | 'comunidad';

export interface Card {
  /** `p-<INE code>` for a province (and Ceuta, Melilla), `c-<comunidad id>` for a comunidad. */
  id: string;
  kind: CardKind;
  name: string;
  alts: string[];
  /** Province codes lit for this card. */
  shapes: string[];
  comunidad: string;
  chunk: number;
  /** Ask "¿De qué comunidad es?" after it (provinces of multi-province comunidades only). */
  followUp: boolean;
}

const C = (id: string, name: string, alts: string[], color: string, regionShape: string, provinces: string[], chunk: number): Comunidad =>
  ({ id, name, alts, color, regionShape, provinces, chunk });

export const COMUNIDADES: Comunidad[] = [
  C('asturias', 'Asturias', ['Principado de Asturias'], '#5b8def', '03', ['33'], 1),
  C('cantabria', 'Cantabria', [], '#f4a23c', '06', ['39'], 1),
  C('rioja', 'La Rioja', [], '#ec7fb6', '17', ['26'], 1),
  C('navarra', 'Navarra', ['Comunidad Foral de Navarra', 'Nafarroa'], '#9b6ad6', '15', ['31'], 1),
  C('madrid', 'Madrid', ['Comunidad de Madrid'], '#ff5c8a', '13', ['28'], 1),
  C('murcia', 'Murcia', ['Región de Murcia'], '#e86a92', '14', ['30'], 1),
  C('baleares', 'Islas Baleares', ['Baleares', 'Illes Balears'], '#29b6c6', '04', ['07'], 1),
  C('ceuta', 'Ceuta', ['Ciudad Autónoma de Ceuta'], '#9c7be0', '18', ['51'], 2),
  C('melilla', 'Melilla', ['Ciudad Autónoma de Melilla'], '#5f8ff0', '19', ['52'], 2),
  C('canarias', 'Canarias', ['Islas Canarias'], '#ffb03b', '05', ['38', '35'], 3),
  C('extremadura', 'Extremadura', [], '#6cc1e0', '11', ['10', '06'], 3),
  C('aragon', 'Aragón', [], '#4cc38a', '02', ['22', '50', '44'], 4),
  C('paisvasco', 'País Vasco', ['Euskadi'], '#e2556b', '16', ['48', '20', '01'], 4),
  C('valenciana', 'Comunidad Valenciana', ['Comunitat Valenciana'], '#ff8a5b', '10', ['12', '46', '03'], 4),
  C('galicia', 'Galicia', [], '#2bb3a3', '12', ['15', '27', '36', '32'], 5),
  C('cataluna', 'Cataluña', ['Catalunya'], '#f2b134', '09', ['17', '25', '08', '43'], 5),
  C('clm', 'Castilla-La Mancha', [], '#b98ce0', '08', ['02', '16', '45', '19', '13'], 6),
  C('andalucia', 'Andalucía', [], '#3dbb7e', '01', ['21', '41', '14', '23', '11', '29', '18', '04'], 7),
  C('cyl', 'Castilla y León', [], '#d9a441', '07', ['24', '34', '09', '49', '47', '42', '37', '05', '40'], 8),
];

const P = (code: string, name: string, comunidad: string, alts: string[] = []): Province => ({ code, name, alts, comunidad });

export const PROVINCES: Province[] = [
  P('01', 'Álava', 'paisvasco', ['Araba']),
  P('02', 'Albacete', 'clm'),
  P('03', 'Alicante', 'valenciana', ['Alacant']),
  P('04', 'Almería', 'andalucia'),
  P('05', 'Ávila', 'cyl'),
  P('06', 'Badajoz', 'extremadura'),
  P('07', 'Islas Baleares', 'baleares', ['Baleares', 'Illes Balears']),
  P('08', 'Barcelona', 'cataluna'),
  P('09', 'Burgos', 'cyl'),
  P('10', 'Cáceres', 'extremadura'),
  P('11', 'Cádiz', 'andalucia'),
  P('12', 'Castellón', 'valenciana', ['Castelló', 'Castellón de la Plana']),
  P('13', 'Ciudad Real', 'clm'),
  P('14', 'Córdoba', 'andalucia'),
  P('15', 'A Coruña', 'galicia', ['La Coruña']),
  P('16', 'Cuenca', 'clm'),
  P('17', 'Girona', 'cataluna', ['Gerona']),
  P('18', 'Granada', 'andalucia'),
  P('19', 'Guadalajara', 'clm'),
  P('20', 'Gipuzkoa', 'paisvasco', ['Guipúzcoa']),
  P('21', 'Huelva', 'andalucia'),
  P('22', 'Huesca', 'aragon'),
  P('23', 'Jaén', 'andalucia'),
  P('24', 'León', 'cyl'),
  P('25', 'Lleida', 'cataluna', ['Lérida']),
  P('26', 'La Rioja', 'rioja'),
  P('27', 'Lugo', 'galicia'),
  P('28', 'Madrid', 'madrid', ['Comunidad de Madrid']),
  P('29', 'Málaga', 'andalucia'),
  P('30', 'Murcia', 'murcia', ['Región de Murcia']),
  P('31', 'Navarra', 'navarra', ['Comunidad Foral de Navarra', 'Nafarroa']),
  P('32', 'Ourense', 'galicia', ['Orense']),
  P('33', 'Asturias', 'asturias', ['Principado de Asturias']),
  P('34', 'Palencia', 'cyl'),
  P('35', 'Las Palmas', 'canarias', ['Las Palmas de Gran Canaria']),
  P('36', 'Pontevedra', 'galicia'),
  P('37', 'Salamanca', 'cyl'),
  P('38', 'Santa Cruz de Tenerife', 'canarias'),
  P('39', 'Cantabria', 'cantabria'),
  P('40', 'Segovia', 'cyl'),
  P('41', 'Sevilla', 'andalucia'),
  P('42', 'Soria', 'cyl'),
  P('43', 'Tarragona', 'cataluna'),
  P('44', 'Teruel', 'aragon'),
  P('45', 'Toledo', 'clm'),
  P('46', 'Valencia', 'valenciana', ['València']),
  P('47', 'Valladolid', 'cyl'),
  P('48', 'Bizkaia', 'paisvasco', ['Vizcaya']),
  P('49', 'Zamora', 'cyl'),
  P('50', 'Zaragoza', 'aragon'),
];

export const comunidadById = (id: string): Comunidad => COMUNIDADES.find((c) => c.id === id)!;

function buildCards(): Card[] {
  const cards: Card[] = [];
  for (const com of COMUNIDADES) {
    const single = com.provinces.length === 1;
    for (const code of com.provinces) {
      const p = PROVINCES.find((x) => x.code === code);
      // Ceuta and Melilla have no province: the card is the ciudad autónoma itself
      const name = p?.name ?? com.name;
      const alts = p?.alts ?? com.alts;
      cards.push({ id: `p-${code}`, kind: 'province', name, alts, shapes: [code], comunidad: com.id, chunk: com.chunk, followUp: !single });
    }
    // after its provinces: a session introduces the comunidad card once its provinces are on the way
    if (!single) {
      cards.push({ id: `c-${com.id}`, kind: 'comunidad', name: com.name, alts: com.alts, shapes: [...com.provinces], comunidad: com.id, chunk: com.chunk, followUp: false });
    }
  }
  return cards;
}

export const CARDS: Card[] = buildCards();
const BY_ID = new Map(CARDS.map((c) => [c.id, c]));
export const cardById = (id: string): Card => BY_ID.get(id)!;
export const isCardId = (id: string) => BY_ID.has(id);
