import { CONFIG } from '../config';
import { CARDS } from '../data/spain';

/** The ladder (spec §5.2). */
export type Step = 0 | 1 | 2 | 3 | 4 | 5 | 6;
export const STEP_NAMES: Record<Step, string> = {
  0: 'Ver', 1: 'Señalar', 2: 'Elegir', 3: 'Pistas', 4: 'Primera', 5: 'Sola', 6: 'Mapa mudo',
};
export const LAST_STEP: Step = 6;

export interface CardState {
  step: Step;
  /** -1 = on the ladder; 0…4 = Leitner box once mastered (spec §5.4). */
  box: number;
  /** dayNumber when a mastered card is due again. */
  due: number;
  /** Once mastered, it stays coloured on her map, whatever happens later. */
  everMastered: boolean;
  seen: boolean;
}

export type Progress = Record<string, CardState>;

export const newCard = (): CardState => ({ step: 0, box: -1, due: 0, everMastered: false, seen: false });

export const isMastered = (c: CardState) => c.box >= 0;
export const isDue = (c: CardState, today: number) => isMastered(c) && c.due <= today;

export function answer(c: CardState, correct: boolean, today: number): CardState {
  const days = CONFIG.leitnerDays;
  if (isMastered(c)) {
    if (!correct) return { ...c, box: -1, step: 4, seen: true };
    const box = Math.min(c.box + 1, days.length - 1);
    return { ...c, box, due: today + days[box], seen: true };
  }
  if (!correct) return { ...c, step: Math.max(0, c.step - 1) as Step, seen: true };
  if (c.step === LAST_STEP) return { ...c, box: 0, due: today + days[0], everMastered: true, seen: true };
  return { ...c, step: (c.step + 1) as Step, seen: true };
}

const MAX_CHUNK = Math.max(...CARDS.map((c) => c.chunk));
const farEnough = (c: CardState | undefined) => !!c && (c.step >= 3 || isMastered(c));

/** The highest open chunk: n + 1 opens once every card of chunks ≤ n is at Pistas or mastered. */
export function openChunks(p: Progress, openAll: boolean): number {
  if (openAll) return MAX_CHUNK;
  let n = 1;
  while (n < MAX_CHUNK && CARDS.filter((c) => c.chunk <= n).every((c) => farEnough(p[c.id]))) n++;
  return n;
}
