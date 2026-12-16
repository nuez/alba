# Provincias y comunidades Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A Spanish PWA at alba.nuezweb.com that teaches Alba (10) the 50 provincias and the comunidades autónomas of Spain by heart, with a clickable map, fading hints, spaced repetition and memory tricks.

**Architecture:** Vite + TypeScript, no framework, the same structure as `/Users/nuez/Sites/sophie` (a `createApp` with screens, `h()` DOM helper, localStorage store, service-worker updater, pre-recorded Mónica clips). The map is pre-projected at build time from es-atlas into a JSON of SVG paths; the app ships no d3. Learning logic (cards, ladder, Leitner, sessions, answer matching) is pure TypeScript, unit-tested.

**Tech Stack:** Vite 5, TypeScript 5, vite-plugin-pwa 0.21, vitest 2 + happy-dom, @fontsource/atkinson-hyperlegible; build-time only: es-atlas 0.6.0, d3-geo 3, d3-composite-projections 2, topojson-client 3.

**Spec:** `docs/superpowers/specs/2026-12-16-provincias-design.md`

## Global Constraints

- Spanish from Spain (es-ES) in every visible and spoken string; `<html lang="es">`.
- Touch-only Android tablet in Chrome; landscape first, portrait must still work.
- Offline after first load (all JS, CSS, fonts, mp3, png, svg precached).
- Progress in localStorage only; `load()` never throws.
- No lives, no timers outside Reto, nothing earned ever goes away (map colour stays once mastered).
- Feedback short and not babyish; instructions one line.
- All tuning values in `src/config.ts`.
- Repo `nuez/alba`, Pages from branch `gh-pages`, `public/CNAME` = `alba.nuezweb.com`, OVH DNS `alba CNAME nuez.github.io.`
- IGN attribution ("Mapa: © Instituto Geográfico Nacional, vía es-atlas") in the parents' corner.

## Review Focus

1. A saved state from an older/broken version (missing keys, unknown card ids, NaN dates) → `load()` falls back per field, never a blank screen. Test in Task 5.
2. Typed answers with stray spaces, capitals, missing article, hyphen vs space, missing accents, old Castilian names → judged as the spec says (§6.3). Tests in Task 3.
3. A drag or pinch on the mapa mudo ending over a province → not an answer. Test in Task 6.
4. A day boundary: a session on 23:55 and another at 00:05 → streak +1, due reviews computed by local calendar day, not 24 h. Test in Task 4.
5. A session with nothing due and every open card mastered → the next chunk opens (or, all done, it serves reviews early) instead of an empty session. Test in Task 4.

---

### Task 1: Scaffold the project

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `.gitignore`, `README.md`, `public/CNAME`, `public/icon.svg`, `public/icon-192.png`, `public/icon-512.png`, `src/main.ts`, `src/app.ts`, `src/build.d.ts`, `src/config.ts`, `src/styles.css`
- Copy from sophie unchanged: `src/ui/dom.ts`, `src/ui/longpress.ts`, `src/update.ts`, `scripts/deploy.sh` (change the URL in its comment), `scripts/gen-audio.mjs` (tmp file name `alba-say.aiff`)
- Copy and trim: `src/audio/speech.ts` (keep `say`, `stopSpeech`, `setVoiceSettings`, `preload`, `ALL_CLIPS`, `hasClip`, `setAudioFactory`; drop numbers/fingers/pet name/praise)
- Test: `tests/smoke.test.ts`

**Interfaces:**
- Produces: `h`, `svgEl`, `clear`, `wait` (dom.ts); `onLongPress(el, ms, fn)`; `say(clips: string[]): Promise<void>`; `createApp(root, state, screens): App` with `App { state; update(fn); go(screen: ScreenId, params?) }`; `type Screen = (root: HTMLElement, app: App, params?: any) => (() => void) | void`; `ScreenId = 'home' | 'practice' | 'summary' | 'reto' | 'parents'`.

- [ ] **Step 1:** `git init`, `.gitignore` = `node_modules/ dist/ .superpowers/ .DS_Store *.log` (docs **are** committed). package.json name `alba-provincias`, scripts identical to sophie plus `"map": "node scripts/build-map.mjs"`. vite.config.ts as sophie's with manifest name `Provincias de España`, short_name `Provincias`, description `Comunidades y provincias de España, de memoria.`, colours from Task 9's palette (placeholder `#f4efe4` / `#2f4858` until then). `npm install`.
- [ ] **Step 2:** Write `tests/smoke.test.ts`: importing `src/app.ts` and calling `createApp` with a stub screen map renders `.screen-home` into a div.
- [ ] **Step 3:** `npx vitest run` → PASS; `npm run build` → succeeds.
- [ ] **Step 4:** Commit `Scaffold Alba's provincias app` (spec, plan and scaffold).

### Task 2: Map data

**Files:**
- Create: `scripts/build-map.mjs`, `src/map/shapes.json` (generated, committed), `src/map/shapes.ts`
- Test: `tests/shapes.test.ts`

**Interfaces:**
- Produces (`src/map/shapes.ts`):
  ```ts
  export interface Shape { code: string; d: string; bbox: [number, number, number, number]; cx: number; cy: number; small: boolean }
  export const VIEWBOX: [number, number, number, number];      // whole Spain incl. Canarias inset
  export const PROVINCE_SHAPES: Record<string, Shape>;          // keyed by 2-digit INE code, '01'…'52'; Gibraltar under 'GI'
  export const REGION_SHAPES: Record<string, Shape>;            // keyed by es-atlas region id '01'…'19'
  export const CANARIAS_BORDER: string;                         // inset frame path
  ```
- `small` = bbox width or height < 2.5 % of the VIEWBOX width (Ceuta, Melilla, maybe Gipuzkoa): the map adds a tap halo.

- [ ] **Step 1:** devDeps `es-atlas@0.6.0 d3-geo@3 d3-composite-projections@2 topojson-client@3`. Script reads `node_modules/es-atlas/es/provinces.json`, `topojson.feature` for `provinces` and `autonomous_regions`, `geoConicConformalSpain().fitExtent([[10,10],[990,790]], provincesFC)`, `geoPath(projection).digits(1)`; writes paths, bboxes (`path.bounds`), centroids, `getCompositionBorders()`. Gibraltar (es-atlas id `54`) stored as `GI`.
- [ ] **Step 2:** Test: 52 province shapes with codes `01`–`52` + `GI`; 19 region shapes excluding Gibraltar (`20`); every bbox inside VIEWBOX; Canarias (35, 38) cx < Spain's mainland west edge or cy > mainland bottom (inset sits bottom-left); Ceuta `51` and Melilla `52` are `small`.
- [ ] **Step 3:** `npm run map && npx vitest run tests/shapes.test.ts` → PASS. Commit.

### Task 3: Spain data, tricks, answer matching

**Files:**
- Create: `src/data/spain.ts`, `src/data/tricks.ts`, `src/learn/match.ts`
- Test: `tests/spain.test.ts`, `tests/match.test.ts`

**Interfaces:**
- Produces (`spain.ts`):
  ```ts
  export interface Comunidad { id: string; name: string; alts: string[]; color: string; regionShape: string; provinces: string[]; chunk: number }
  export interface Province { code: string; name: string; alts: string[]; comunidad: string }
  export type CardKind = 'province' | 'comunidad';
  export interface Card { id: string; kind: CardKind; name: string; alts: string[]; shapes: string[]; comunidad: string; chunk: number; followUp: boolean }
  export const COMUNIDADES: Comunidad[]; export const PROVINCES: Province[]; export const CARDS: Card[];
  export const cardById: (id: string) => Card;
  ```
  Card ids: `p-<INE code>` for provinces, `c-<comunidad id>` for multi-province comunidades, `p-51`/`p-52` for Ceuta/Melilla. Single-province comunidades and Ceuta/Melilla: one card, `kind: 'province'`, `followUp: false`. Comunidad card `shapes` = its province codes.
  Chunks (spec §5.1): 1 = Asturias, Cantabria, La Rioja, Navarra, Madrid, Murcia, Islas Baleares; 2 = Ceuta, Melilla; 3 = Canarias, Extremadura; 4 = Aragón, País Vasco, Comunidad Valenciana; 5 = Galicia, Cataluña; 6 = Castilla-La Mancha; 7 = Andalucía; 8 = Castilla y León.
  Names and alts exactly as spec §6.4 (comunidad short names typed; long forms in `alts`). Colours: 19 distinct, harmonious, readable with dark text (chosen in Task 9, placeholders fine).
- `tricks.ts`: `export const TRICKS: Record<string /*comunidad id*/, string>`: one line each, Spanish, for a 10-year-old; acronyms in the order she'd see them on the map where possible (e.g. Galicia "CO-LU-PO-OU: Coruña y Lugo arriba, Pontevedra y Ourense abajo").
- Produces (`match.ts`):
  ```ts
  export type Verdict = 'right' | 'accents' | 'wrong';   // 'accents' = right except accents
  export function judge(input: string, card: Card, requireAccents: boolean): Verdict;
  export function hint(name: string, level: 'pistas' | 'primera'): string;
  export function missingAccents(input: string, name: string): number[]; // indexes in name to highlight
  ```

- [ ] **Step 1:** Tests `spain.test.ts`: `PROVINCES.length === 50` (INE codes 01–50) plus Ceuta & Melilla as cards → `CARDS.length === 62`; 10 cards of kind `comunidad`; every province code has a shape in `PROVINCE_SHAPES`; every comunidad's `provinces` matches the es-atlas region membership (counts: Andalucía 8, Castilla y León 9, Castilla-La Mancha 5, Galicia 4, Cataluña 4, Aragón 3, País Vasco 3, Comunidad Valenciana 3, Canarias 2, Extremadura 2); chunk of each comunidad as listed; `TRICKS` has an entry for every comunidad with more than one province.
- [ ] **Step 2:** Tests `match.test.ts`:
  `judge('jaen', Jaén, false) === 'accents'`; `judge('jaen', Jaén, true) === 'wrong'`; `judge(' JAÉN ', …) === 'right'`; `judge('Coruña', A Coruña) === 'right'`; `judge('La Coruña', A Coruña) === 'right'`; `judge('Gerona', Girona) === 'right'`; `judge('Castilla La Mancha', CLM) === 'right'`; `judge('Comunidad Foral de Navarra', Navarra) === 'right'`; `judge('Islas Baleares', Baleares card) === 'right'`; `judge('Leon', León, false) === 'accents'`; `judge('Lugo', Jaén) === 'wrong'`; `judge('', …) === 'wrong'`;
  `hint('Jaén','pistas') === 'J _ _ _'`; `hint('Castilla y León','pistas') === 'C _ _ _ _ _ _ _   y   L _ _ _'` (words separated by three spaces, one-letter words shown whole); `hint('Castilla-La Mancha','pistas') === 'C _ _ _ _ _ _ _ - L _   M _ _ _ _ _'`; `hint('Jaén','primera') === 'J…'`; `missingAccents('jaen','Jaén')` → `[2]`.
- [ ] **Step 3:** Implement. Normalisation: lower-case, trim, collapse spaces, `-` → space, strip a leading `a `/`la `/`el `/`las `/`illes `/`islas ` only when the name or alt has it, NFD + strip combining marks for the accent-blind comparison.
- [ ] **Step 4:** `npx vitest run` → PASS. Commit.

### Task 4: Learning engine

**Files:**
- Create: `src/learn/progress.ts`, `src/learn/session.ts`, `src/learn/day.ts`
- Modify: `src/config.ts`
- Test: `tests/progress.test.ts`, `tests/session.test.ts`

**Interfaces:**
- Consumes: `CARDS`, `Card`, `cardById` (Task 3).
- Produces:
  ```ts
  // config.ts
  export const CONFIG = { sessionMinutes: 10, sessionCards: 30, leitnerDays: [1, 3, 7, 14, 30], requeueMin: 3, requeueMax: 5, followUpChance: 0.5, retoSeconds: 60, retoMinMastered: 10, clipTimeoutMs: 4000, voice: true } as const;
  // day.ts
  export const dayNumber: (t: number) => number;   // local calendar day index
  // progress.ts
  export type Step = 0 | 1 | 2 | 3 | 4 | 5 | 6;
  export const STEP_NAMES: Record<Step, string>; // 'Ver','Señalar','Elegir','Pistas','Primera','Sola','Mapa mudo'
  export interface CardState { step: Step; box: number /* -1 = not mastered, 0..4 = Leitner box */; due: number /* dayNumber */; everMastered: boolean; seen: boolean }
  export type Progress = Record<string, CardState>;
  export const newCard: () => CardState;   // {step:0, box:-1, due:0, everMastered:false, seen:false}
  export function answer(c: CardState, correct: boolean, today: number): CardState;
  export function openChunks(p: Progress, openAll: boolean): number;      // highest open chunk
  export function isDue(c: CardState, today: number): boolean;
  // session.ts
  export interface Session { queue: string[]; done: number; startedAt: number }
  export function startSession(p: Progress, today: number, openAll: boolean, rnd?: () => number): Session;
  export function requeue(s: Session, cardId: string, rnd?: () => number): void; // inserts 3–5 ahead
  export function listRoundsReady(p: Progress): string[];  // comunidad ids whose provinces are all step ≥ 3
  ```
- `answer` rules (spec §5.2, §5.4): on the ladder, correct → step+1; at step 6 correct → `box 0`, `due = today + 1`, `everMastered = true`. Wrong → step−1 (min 0). Mastered (box ≥ 0) correct → box+1 (max 4), due = today + leitnerDays[box]. Mastered wrong → box −1, step 4. `everMastered` never resets.
- Chunk rule: chunk n+1 opens when every card in chunks ≤ n has step ≥ 3 or box ≥ 0.
- `startSession` order: due mastered cards, then ladder cards of open chunks (lowest step first), then unseen cards of the newest open chunk (a comunidad card after its provinces), up to `sessionCards`. If that yields nothing: open the next chunk; if all 62 are mastered, take the soonest-due ones.

- [ ] **Step 1:** Tests: the ladder up and down; wrong at step 0 stays 0; step 6 correct → box 0, due tomorrow; box 2 correct → box 3, due +14; box 3 wrong → box −1, step 4, everMastered stays true; `openChunks` on fresh progress = 1, after all chunk-1 cards reach step 3 = 2; `openAll` → 8; `dayNumber` for 23:55 and 00:05 next day differ by 1 (Review Focus 4); `startSession` on fresh progress gives the 7 chunk-1 cards; with everything in chunk 1–2 mastered and nothing due it opens chunk 3 (Review Focus 5); `requeue` places the id 3–5 positions ahead (rnd fixed); `listRoundsReady`.
- [ ] **Step 2:** Implement, run `npx vitest run` → PASS. Commit.

### Task 5: Store

**Files:**
- Create: `src/state/store.ts`
- Test: `tests/store.test.ts`

**Interfaces:**
- Consumes: `Progress`, `newCard` (Task 4), `CARDS`.
- Produces:
  ```ts
  export interface Settings { voice: boolean; rate: number; requireAccents: boolean; openAll: boolean; sessionMinutes: number; sessionCards: number }
  export interface AppState { version: 1; progress: Progress; streak: number; lastDay: number; retoBest: number; ownTricks: Record<string, string>; listRounds: Record<string, number /* times completed */>; settings: Settings }
  export const STORAGE_KEY = 'alba-provincias-v1';
  export function defaultState(): AppState;  // a newCard() for every card id
  export function load(storage?: Storage): AppState;
  export function save(s: AppState, storage?: Storage): void;
  export function markPlayed(s: AppState, today: number): void; // streak: same day no change, next day +1, gap → 1
  ```

- [ ] **Step 1:** Tests: default has 62 cards; round-trip; corrupt JSON → default; a save missing `settings.requireAccents` gets `false`; unknown card ids dropped, missing ones added; a card with `step: 9` or `due: NaN` reset to `newCard()` (Review Focus 1); `markPlayed` streak cases.
- [ ] **Step 2:** Implement, PASS, commit.

### Task 6: Map view

**Files:**
- Create: `src/ui/mapView.ts`
- Test: `tests/mapView.test.ts`

**Interfaces:**
- Consumes: `PROVINCE_SHAPES`, `REGION_SHAPES`, `VIEWBOX`, `CANARIAS_BORDER`.
- Produces:
  ```ts
  export interface MapView {
    el: SVGSVGElement;
    fill(code: string, color: string | null): void;       // province fill (null = blank paper)
    mark(codes: string[], how: 'lit' | 'right' | 'wrong' | 'none'): void;
    zoomTo(codes: string[] | 'spain', animate?: boolean): void;   // viewBox to bbox + 12 % margin
    onTap(fn: (code: string) => void): void;              // a tap, never a drag or pinch
    setPanZoom(on: boolean): void;                       // pinch-zoom + pan (mapa mudo only)
    label(code: string, text: string | null): void;       // name on the map (Ver step)
  }
  export function mapView(): MapView;
  ```
- Tap = pointerdown→pointerup with < 8 px movement, < 500 ms, single pointer. `small` shapes get a transparent circle (r = 2.5 % of view width) with the same code. Region outlines drawn thicker above provinces. Canarias frame drawn.

- [ ] **Step 1:** Tests (happy-dom, dispatch PointerEvents): a tap on path `p-23` calls back `'23'`; a pointerdown/pointermove 30 px/pointerup on it does not (Review Focus 3); two simultaneous pointers do not; `zoomTo(['15','27','32','36'])` sets a viewBox containing all four bboxes; `fill('23', '#abc')` sets the fill.
- [ ] **Step 2:** Implement, PASS, commit.

### Task 7: On-screen keyboard

**Files:**
- Create: `src/ui/keyboard.ts`
- Test: `tests/keyboard.test.ts`

**Interfaces:**
- Produces: `export function keyboard(onChange: (text: string) => void, onEnter: () => void): { el: HTMLElement; value(): string; clear(): void }`. Rows: `Q W E R T Y U I O P` / `A S D F G H J K L Ñ` / `´ Z X C V B N M ⌫` / `espacio - ✓`. The `´` key makes the next vowel accented (á é í ó ú). Long press on a vowel also gives its accented form.

- [ ] **Step 1:** Tests: the sequence J A ´ E N → `'Jaén'`; ⌫ removes one character; first letter capitalised automatically, and after a space or hyphen.
- [ ] **Step 2:** Implement, PASS, commit.

### Task 8: Practice screen and the card steps

**Files:**
- Create: `src/screens/practice.ts`, `src/screens/summary.ts`, `src/practice/question.ts`
- Test: `tests/question.test.ts`, `tests/practice.test.ts`

**Interfaces:**
- Consumes: Tasks 3–7.
- Produces (`question.ts`):
  ```ts
  export type Question =
    | { type: 'ver'; card: Card }
    | { type: 'tap'; card: Card; whole: boolean }               // step 1 (zoomed) / 6 (whole map, pan-zoom on)
    | { type: 'choose'; card: Card; options: string[] }         // step 2, 4 names
    | { type: 'type'; card: Card; hint: string | null }          // steps 3–5
    | { type: 'whichComunidad'; card: Card; options: string[] | null } // follow-up; null = typed
    | { type: 'list'; comunidad: Comunidad; shown: 'first' | 'none' };
  export function questionFor(card: Card, c: CardState, p: Progress, rnd?: () => number): Question;
  export function distractors(card: Card, n: number, rnd?: () => number): string[]; // same comunidad first, then same kind
  ```
- Practice screen: map ≈ 65 % of the width in landscape (top in portrait), card panel beside it. Ver step: zoom to comunidad, light the province, label it, `say(['nombre_'+id])`, show trick (her own if set), "Siguiente". After an answer: right → brief green on the map, the name spoken, next; `accents` → right, with the accent letters highlighted for 1.5 s; wrong → the correct province lit and named, the trick shown, "Vale" button, `requeue`. Follow-up per `card.followUp` and `CONFIG.followUpChance`. List rounds slotted in after every 8 cards when `listRoundsReady` is non-empty. Session ends at `sessionCards` or `sessionMinutes` (checked between cards) → `summary`, which lists steps gained, newly mastered names and shows the map; "Seguir" restarts a session.
- An "Escribir mi truco" button on the trick lets her save `ownTricks[comunidad]`.

- [ ] **Step 1:** Tests `question.test.ts`: step 0 → `ver`; 1 → `tap` not whole; 2 → `choose` with 4 unique options containing the answer; 3 → hint `pistas`; 4 → `primera`; 5 → null hint; 6 → `tap` whole; a comunidad card at step 2 gets comunidad options only; distractors for Madrid (single-province) come from other cards; for a comunidad card's `tap` question a tap on any of its provinces counts as right (`isRightTap(q, code): boolean` exported from `question.ts`); `whichComunidad` has options while the comunidad card is below step 3, `null` (typed) from step 3.
- [ ] **Step 2:** Test `practice.test.ts` (happy-dom): on fresh state, the screen shows a Ver card for a chunk-1 province; pressing Siguiente moves to the next card and the state's card is `seen`; answering a `choose` wrongly re-shows that card within 5 cards.
- [ ] **Step 3:** Implement, PASS, commit.

### Task 9: Home, Reto, Parents, look

**Files:**
- Create: `src/screens/home.ts`, `src/screens/reto.ts`, `src/screens/parents.ts`
- Modify: `src/styles.css`, `src/data/spain.ts` (final colours), `vite.config.ts` (theme colours), `public/icon*`
- Test: `tests/home.test.ts`

**Interfaces:**
- Home: her map, provinces with `everMastered` filled in their comunidad colour, a comunidad fully mastered gets a bold outline; counter "23 de 52"; racha; "Practicar" (big); "Reto" (disabled until `retoMinMastered` mastered); parents' door (hold bottom-left 3 s → `parents`).
- Reto: 60 s, questions mixing `choose` and whole-map `tap` on everMastered cards, count right answers, show best; never touches progress.
- Parents: per comunidad the step of each card and box of mastered ones; switches `requireAccents`, `voice`, `openAll`; session length; reset (confirm in-page, no `confirm()`); build date `__BUILD__`; IGN credit.
- Look: use the frontend-design skill. Grown-up atlas: paper background, crisp ink lines, 19 colours, Atkinson Hyperlegible.

- [ ] **Step 1:** Test: home with one mastered province fills only that path; Reto button disabled below 10 mastered; long press 3 s goes to parents.
- [ ] **Step 2:** Implement, PASS. Check in Chrome at 1280×800 and 800×1280 (`npm run dev`). Commit.

### Task 10: Voice

**Files:**
- Create: `src/audio/phrases.json`, `public/audio/*.mp3` (generated, committed)

- [ ] **Step 1:** phrases: `nombre_<card id>` for every card with its display name; prompts `toca` ("Toca"), `de_que_comunidad` ("¿De qué comunidad es?"), `bien` ("Bien."), `es` ("Es"). Practice says `['toca', 'nombre_p-23']` etc.
- [ ] **Step 2:** `npm run audio` → "audio: N generated". Build, check clips play in Chrome. Commit.

### Task 11: Publish

- [ ] **Step 1:** `gh repo create nuez/alba --public --source . --push` (public, as sophie, needed for free Pages).
- [ ] **Step 2:** `npm run deploy`; `gh api -X POST repos/nuez/alba/pages -f 'source[branch]=gh-pages' -f 'source[path]=/'`; `gh api -X PUT repos/nuez/alba/pages -f cname=alba.nuezweb.com`.
- [ ] **Step 3:** OVH (Chrome, user logged in): zone nuezweb.com → add CNAME `alba` → `nuez.github.io.`; verify `dig +short alba.nuezweb.com` → `nuez.github.io.`
- [ ] **Step 4:** Once GitHub has the certificate, `gh api -X PUT repos/nuez/alba/pages -F https_enforced=true`; `curl -sI https://alba.nuezweb.com` → 200. Update README (as sophie's, for Alba).
