/**
 * A memory trick per comunidad (spec §5.6), shown on the Ver step and after a wrong answer.
 * First draft by Claude, for the parents to review. Alba can replace any of them with her own.
 */
export const TRICKS: Record<string, string> = {
  asturias: 'Una sola provincia, que se llama igual que la comunidad. Mira al mar Cantábrico.',
  cantabria: 'Una sola provincia, entre Asturias y el País Vasco. Le da nombre al mar Cantábrico.',
  rioja: 'Una sola provincia, pequeñita, junto al río Ebro. Tierra de vino.',
  navarra: 'Una sola provincia. Toca Francia por los Pirineos.',
  madrid: 'Una sola provincia, justo en el centro, como el ombligo de España.',
  murcia: 'Una sola provincia, en el sureste, entre Andalucía y Alicante.',
  baleares: 'Mallorca, Menorca, Ibiza y Formentera: todas las islas son una sola provincia.',
  ceuta: 'Ciudad autónoma en África, justo enfrente de Cádiz, al otro lado del estrecho.',
  melilla: 'Ciudad autónoma en África, más al este que Ceuta, enfrente de Almería.',
  canarias: 'Las Palmas al este (Gran Canaria, Lanzarote, Fuerteventura); Santa Cruz de Tenerife al oeste. ¡Ojo: la isla de La Palma es de Santa Cruz!',
  extremadura: 'CA-BA: Cáceres en la Cabeza (arriba), Badajoz en la Base (abajo).',
  aragon: 'HU-ZA-TE, de arriba abajo: Huesca, Zaragoza, Teruel. «HUevo, ZAnahoria y TÉ».',
  paisvasco: 'B-G-A: Bizkaia y Gipuzkoa miran al mar; Álava se queda abajo, sin playa.',
  valenciana: 'CAS-VA-A, de arriba abajo: Castellón, Valencia, Alicante. «CASi VAmos Andando».',
  galicia: 'Coruña y Lugo arriba, Pontevedra y Ourense abajo: «COco y LUna arriba, POllo y Oso abajo».',
  cataluna: 'Girona arriba a la derecha, Lleida a la izquierda, Barcelona en la costa, Tarragona abajo: «La GIrafa LLEva un BARco a TArragona».',
  clm: '«ALBA CUENTA TODO, GUAPA CIUDAD»: Albacete, Cuenca, Toledo, Guadalajara, Ciudad Real.',
  andalucia: 'Fila de arriba HU-SE-CÓ-JA (Huelva, Sevilla, Córdoba, Jaén); fila de abajo CÁ-MÁ-GRA-AL (Cádiz, Málaga, Granada, Almería).',
  cyl: 'Tres filas de tres: «León Pinta Barcos, Zorro Vende Sopa, Sapo Ama Setas»: León, Palencia, Burgos / Zamora, Valladolid, Soria / Salamanca, Ávila, Segovia.',
};
