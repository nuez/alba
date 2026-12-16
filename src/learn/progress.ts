import { CONFIG } from '../config';

export type Step = number;

export interface CardState {
  /** For a card not yet known: how many times in a row she knew it (flashcards spec). */
  step: Step;
  /** -1 = not known yet; 0…4 = Leitner box once known (spec §5.4). */
  box: number;
  /** dayNumber when a known card is due again. */
  due: number;
  /** Once known, it stays coloured on her map, whatever happens later. */
  everMastered: boolean;
  seen: boolean;
}

export type Progress = Record<string, CardState>;

export const newCard = (): CardState => ({ step: 0, box: -1, due: 0, everMastered: false, seen: false });

export const isMastered = (c: CardState) => c.box >= 0;
export const isDue = (c: CardState, today: number) => isMastered(c) && c.due <= today;

/** "Me la sabía" (knew) or "No me la sabía" on a flashcard. */
export function answer(c: CardState, knew: boolean, today: number): CardState {
  const days = CONFIG.leitnerDays;
  if (isMastered(c)) {
    if (!knew) return { ...c, box: -1, step: 0, seen: true };
    const box = Math.min(c.box + 1, days.length - 1);
    return { ...c, box, due: today + days[box], seen: true };
  }
  if (!knew) return { ...c, step: 0, seen: true };
  const inARow = c.step + 1;
  if (inARow >= CONFIG.knownInARow) return { ...c, step: inARow, box: 0, due: today + days[0], everMastered: true, seen: true };
  return { ...c, step: inARow, seen: true };
}
