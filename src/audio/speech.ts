import { CONFIG } from '../config';
import phrases from './phrases.json';

export type Clip = string;
export const hasClip = (id: string) => id in phrases;

const BASE = (import.meta as any).env?.BASE_URL ?? '/';
const urlFor = (id: Clip) => `${BASE}audio/${id}.mp3`;

let makeAudio: () => HTMLAudioElement = () => new Audio();
let settings = { voice: true, rate: 1 };
let token = 0;
let current: HTMLAudioElement | null = null;
let currentFinish: (() => void) | null = null;

export function setAudioFactory(f: () => HTMLAudioElement) { makeAudio = f; }
export function setVoiceSettings(s: { voice: boolean; rate: number }) { settings = { ...s }; }

export function stopSpeech() {
  token++;
  try { current?.pause(); } catch { /* ignore */ }
  current = null;
  const f = currentFinish;
  currentFinish = null;
  f?.();
}

function playOne(id: Clip, my: number): Promise<void> {
  return new Promise((resolve) => {
    if (my !== token) return resolve();
    const a = makeAudio();
    current = a;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (currentFinish === finish) currentFinish = null;
      resolve();
    };
    currentFinish = finish;
    const timer = setTimeout(finish, CONFIG.clipTimeoutMs);
    a.addEventListener('ended', finish);
    a.addEventListener('error', finish);
    a.src = urlFor(id);
    a.playbackRate = settings.rate;
    try {
      const p = a.play();
      if (p && typeof p.catch === 'function') p.catch(finish);
    } catch {
      finish();
    }
  });
}

/** Play clips one after another. Always resolves; never blocks the app. Unknown clips are skipped. */
export async function say(clips: Clip[]): Promise<void> {
  stopSpeech();
  const my = token;
  if (!settings.voice) return;
  for (const c of clips) {
    if (my !== token) return;
    if (!hasClip(c)) continue;
    await playOne(c, my);
  }
}

/** Warm the browser cache so clips start instantly. */
export function preload(ids: Clip[]) {
  for (const id of ids) {
    try { fetch(urlFor(id)).catch(() => {}); } catch { /* ignore */ }
  }
}
export const ALL_CLIPS = Object.keys(phrases);
