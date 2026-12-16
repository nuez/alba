// Rewrites src/audio/phrases.json from the card names. Then `npm run audio` records the new ones.
// Run with `npm run phrases` (vite-node, so it can import the TypeScript data).
import { writeFileSync } from 'node:fs';
import { CARDS } from '../src/data/spain';

const phrases: Record<string, string> = { toca: 'Toca', de_que_comunidad: '¿De qué comunidad es?' };
for (const c of CARDS) phrases[`nombre_${c.id}`] = c.name;
writeFileSync('src/audio/phrases.json', JSON.stringify(phrases, null, 1) + '\n');
console.log(`phrases: ${Object.keys(phrases).length}`);
