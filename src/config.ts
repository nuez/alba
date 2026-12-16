/** All tuning knobs in one place (spec §6.8). */
export const CONFIG = {
  sessionMinutes: 10,
  sessionCards: 30,
  leitnerDays: [1, 3, 7, 14, 30],
  requeueMin: 3,
  requeueMax: 5,
  /** A card on the ladder answered right comes back this many cards later in the same session … */
  againMin: 5,
  againMax: 8,
  /** … until she has seen it this many times in the session. */
  maxShowsPerSession: 3,
  followUpChance: 0.5,
  retoSeconds: 60,
  retoMinMastered: 10,
  clipTimeoutMs: 4000,
  /** Master switch for the voice; the parents' corner switch works under it. */
  voice: true,
} as const;
