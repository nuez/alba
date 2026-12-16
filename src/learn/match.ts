import type { Card } from '../data/spain';

/** 'accents' = right except for accents (spec §6.3). */
export type Verdict = 'right' | 'accents' | 'wrong';

const ARTICLES = /^(a|la|el|las|los|illes|islas) /;

/** Lower case, trimmed, single spaces, a hyphen counts as a space, no leading article. */
function tidy(s: string): string {
  return s.toLowerCase().trim().replace(/-/g, ' ').replace(/\s+/g, ' ').replace(ARTICLES, '');
}

const noAccents = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').normalize('NFC');
/** Keep ñ an ñ when stripping accents: it's a different letter, not an accented n. */
const plain = (s: string) => noAccents(s.replace(/ñ/g, '\u0000')).replace(/\u0000/g, 'ñ');

export function judge(input: string, card: Card, requireAccents: boolean): Verdict {
  const said = tidy(input.normalize('NFC'));
  if (!said) return 'wrong';
  const names = [card.name, ...card.alts].map((n) => tidy(n.normalize('NFC')));
  if (names.includes(said)) return 'right';
  if (names.map(plain).includes(plain(said))) return requireAccents ? 'wrong' : 'accents';
  return 'wrong';
}

/** 'pistas': first letter + a gap per letter, word by word; 'primera': only the first letter. */
export function hint(name: string, level: 'pistas' | 'primera'): string {
  if (level === 'primera') return `${name[0]}…`;
  const word = (w: string) => (w.length === 1 ? w : [w[0], ...Array.from(w.slice(1), () => '_')].join(' '));
  return name.split(' ').map((w) => w.split('-').map(word).join(' - ')).join('   ');
}

/** Positions in `name` whose accent the answer left out (to highlight them). */
export function missingAccents(input: string, name: string): number[] {
  const a = input.trim().toLowerCase();
  const b = name.toLowerCase();
  if (a.length !== b.length) return [];
  const out: number[] = [];
  for (let i = 0; i < b.length; i++) if (a[i] !== b[i] && plain(a[i]) === plain(b[i])) out.push(i);
  return out;
}
