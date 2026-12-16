# Provincias y comunidades — Design

Date: 2026-12-16
Status: reviewed, awaiting parent approval

## 1. Intent and why

A learning app for Alba, 10, Sophie's older sister. At school in Spain she has to learn the
**comunidades autónomas and the provincias of Spain by heart**. The app's job is to get them into
her long-term memory: which provinces there are, which comunidad each belongs to, and where each
one is on the map.

It is a sister app to `../sophie` ("Mates con mi mascota"): same stack, same way of being installed
on the tablet and published, but pitched at a 10-year-old: no pet to look after, a more grown-up look,
and the reward is her own map of Spain filling in.

Success = she uses it most days for ~10 minutes, and can name every province, say which comunidad
it is in, and place it on a blank map, without help.

## 2. Goals, non-goals, anti-goals

**Goals**
- All 17 comunidades + 2 ciudades autónomas, and all 50 provinces.
- Learning method chosen with the parent (§5): learn one comunidad at a time, map as the anchor,
  hints that fade, active recall, spaced repetition, memory tricks.
- Both directions: name → place on the map, and place → name. Province → comunidad.
- Works on the Android tablet in Chrome, installable, offline after the first load.
- Spanish (Spain) throughout.

**Non-goals (for now)**
- Capitals (of provinces or comunidades), rivers, mountains: possible later sections. The structure
  should let a "Capitales" deck be added beside this one without rework.
- Several children, accounts, cloud sync, logins.
- App stores, ads, purchases.

**Anti-goals**
- Punishment: no lives, no losing progress, no score that goes down. A wrong answer just makes the
  card come back sooner with more help.
- Babyish: no cartoon pet, no "¡Muy bien, campeona!" after every tap. Feedback is short.
- Reading walls of text: instructions are one line.
- Grinding what she knows: cards she has mastered come back rarely.
- The timed challenge leaking into learning: time pressure lives only in the optional "Reto" mode,
  only on cards she has already mastered.

## 3. Constraints

- **Device:** Android tablet, Chrome, touch only. Landscape first, portrait must still work.
- **Language:** es-ES. Names as current school textbooks give them (§6.4).
- **Readable presentation:** Atkinson Hyperlegible (self-hosted, as in Sophie), large type,
  calm colours. No reason to think Alba is dyslexic, but it costs nothing.
- **Offline:** PWA, every asset cached.
- **Progress** on the device only (localStorage), as in Sophie.
- **Hosting:** GitHub Pages, repo `nuez/alba`, branch `gh-pages`, custom domain
  `alba.nuezweb.com`.

## 4. Approaches considered

1. **Web app, same stack as Sophie (chosen).** Vite + TypeScript, no framework, vite-plugin-pwa,
   vitest, deploy script that pushes `dist/` to `gh-pages`. Map drawn as SVG from open IGN data.
   The parent already knows how to run, test and deploy it; Sophie's patterns (screens, store,
   parents' corner, update-on-new-version, audio clip generation) carry straight over.
2. **Ready-made flashcard tool (Anki / Quizlet deck).** Spaced repetition for free, but no
   clickable map, no fading hints in the way chosen in §5, and not a thing a 10-year-old opens by
   herself. Rejected.
3. **Copy Sophie's repo and strip it.** Faster start, but most of Sophie is sums, hands and pet
   care, and she would inherit all of it. Rejected: new repo, with the reusable pieces copied in.

## 5. Learning method (decided with the parent)

### 5.1 Chunks: one comunidad at a time

Order (easy wins first, the big ones last):

1. The seven single-province comunidades: Asturias, Cantabria, La Rioja, Navarra, Madrid,
   Murcia, Islas Baleares.
2. Ceuta and Melilla.
3. Canarias (2), Extremadura (2).
4. Aragón (3), País Vasco (3), Comunidad Valenciana (3).
5. Galicia (4), Cataluña (4).
6. Castilla-La Mancha (5).
7. Andalucía (8).
8. Castilla y León (9).

A new chunk opens when every card of the chunks so far has reached at least the "Pistas" step
(§5.2). The parents' corner can open everything at once.

**Cards** (builder's call, after review):
- 50 **province cards**. For the 7 single-province comunidades (Asturias, Cantabria, La Rioja,
  Navarra, Madrid, Murcia, Islas Baleares) the province card is also the comunidad card: same shape,
  same name, one card. They get no "¿De qué comunidad es?" follow-up.
- 10 **comunidad cards** for the multi-province ones (Andalucía, Aragón, Canarias,
  Castilla-La Mancha, Castilla y León, Cataluña, Comunidad Valenciana, Extremadura, Galicia,
  País Vasco): name the lit comunidad; tap a named one.
- 2 **ciudad autónoma cards**: Ceuta and Melilla. They have no province; they behave like a
  single-province comunidad.
- 62 cards in all. The comunidad card of a chunk is introduced together with its provinces.

### 5.2 The ladder: hints that fade

Each card (a province, or a comunidad) has a step:

| Step | She sees | She does |
|------|----------|----------|
| 0 Ver | Map zooms to the comunidad, the province lights up, its name appears and is spoken, the trick for the comunidad is shown | taps "Siguiente" |
| 1 Señalar | "Toca Jaén" | taps it on the map (zoomed to the comunidad) |
| 2 Elegir | a lit province | picks its name from 4 (distractors from the same comunidad first) |
| 3 Pistas | a lit province + `J _ _ n` | types the name; the hint shows the first letter and the length |
| 4 Primera | a lit province + `J…` | types the name; only the first letter |
| 5 Sola | a lit province, empty box | types the name |
| 6 Mapa mudo | "Toca Jaén", whole map of Spain, not zoomed | taps it |

Right on the first try → up one step. Wrong → she is shown the answer, the card drops one step
(stored) and comes back 3 to 5 cards later. Never more than one step down per answer.

The Pistas hint works per word, with spaces and hyphens shown as they are:
`C _ _ _ _ _ _ _  y  L _ _ _`, `C _ _ _ _ _ _ _ - L _  M _ _ _ _ _`. Matching ignores the
difference between a space and a hyphen.

For province cards at step ≥ 2, a second question follows the right answer half the time:
"¿De qué comunidad es?" (pick from 4; typed once the comunidad card itself is at step ≥ 3).

### 5.3 "Lista" round

When every province of a comunidad is at step ≥ 3, that comunidad gets a list round:
"Galicia tiene 4 provincias" and four boxes with the first letter shown, any order. Later rounds
drop the first letters. It ends by lighting them all up on the map.

### 5.4 Spaced repetition

A card that passes step 6 is **mastered** and goes into review boxes (Leitner):
due again after 1, 3, 7, 14, 30 days. A correct review moves it to the next box; a wrong one sends
it back to box 1 and down to step 4 (stored); it climbs the ladder again from there and re-enters
box 1 when it passes step 6.

Once a province has been mastered it **stays coloured on her map**, even after a failed review:
nothing she has earned goes away (§2 anti-goals). A session serves due reviews first, then
cards on the ladder, then new cards from the open chunk.

### 5.5 Session

A session is about 10 minutes or 30 cards, whichever comes first (tunable). It ends with a short
summary: cards moved up, provinces newly mastered, the map with today's new colour. She can keep
going if she wants.

### 5.6 Tricks

Each comunidad has a memory trick: an acronym, a silly sentence or a shape ("Galicia: CO-LU-OU-PO,
como un chiste"). Written in `src/data/tricks.ts` by the builder, for the parent to review and
change. On the Ver step and after a wrong answer the trick is shown. She can replace any trick with
her own (a text box); hers is shown instead from then on.

### 5.7 Reward

- **Her map:** the home screen is the map of Spain. Provinces start blank; each fills with its
  comunidad's colour as it gets mastered, and a comunidad gets a bold outline when all its provinces
  are done. This is the main reward.
- **Racha:** days in a row with a session, shown quietly. Missing a day resets it, nothing else.
- **Reto:** optional mode from the home screen, once at least 10 cards are mastered: as many as she
  can in 60 seconds (mixed step-2 and step-6 questions on mastered cards only), personal best kept.
  Does not change any card's step or box. The 3 wrong choices come from all cards of the same
  kind, not only mastered ones.

## 6. Details

### 6.1 Map

- Data: `es-atlas` 0.6.0 (MIT; IGN data, © Instituto Geográfico Nacional, attribution in the
  parents' corner), `es/provinces.json`. Checked: it holds 53 province shapes (the 50 provinces,
  Ceuta, Melilla and Gibraltar) with INE codes and names, and 20 autonomous-region shapes.
- The province → comunidad list is written by hand in `src/data/` (it never changes); a test
  checks it against the INE codes in the map data.
- A build-time script projects it with `geoConicConformalSpain` (d3-composite-projections, puts
  Canarias in an inset near the peninsula) and writes SVG path strings to a JSON file in `src/`.
  The app itself ships no d3.
- Gibraltar is drawn in grey and is never asked.
- Ceuta, Melilla and small islands get an invisible larger tap area around them.
- Zooming to a comunidad = animating the SVG viewBox to its bounds plus a margin.
- Tap targets must work with a finger on the tablet: on the zoomed views every province is large
  enough. On the mapa mudo step (whole of Spain) she can pinch-zoom and pan, because Gipuzkoa,
  Bizkaia or La Rioja are only a finger wide at full view; a tap is an answer, a drag or pinch is
  not. A tap on a neighbouring province counts as wrong, and the right one is shown.

### 6.2 Typing

A custom on-screen keyboard (Spanish layout with Ñ, Á É Í Ó Ú behind a long press or a tilde key),
as Sophie uses its own pad: no Android keyboard covering half the screen, no autocorrect.

### 6.3 Answer matching

- Case-insensitive, ignores spaces at the ends and the article where it's optional
  ("Coruña" = "A Coruña").
- **Accents:** an answer right except for accents counts as right, and the correct spelling is shown
  with the missing accent highlighted. A parents' corner switch "Exigir tildes" makes it count as
  wrong instead. (The parent didn't say whether school marks accents; off by default.)
- Accepted alternative names (§6.4).

### 6.4 Names

Shown names follow current Spanish textbooks (official forms): A Coruña, Ourense, Girona, Lleida,
Gipuzkoa, Bizkaia, Álava, Illes Balears / Islas Baleares (show "Islas Baleares"), Alicante,
Castellón, Valencia, Las Palmas, Santa Cruz de Tenerife. Accepted as right too: La Coruña, Orense,
Gerona, Lérida, Guipúzcoa, Vizcaya, Araba, Baleares, Alacant, Castelló, València.

Comunidades: Andalucía, Aragón, Asturias (Principado de Asturias), Islas Baleares, Canarias,
Cantabria, Castilla-La Mancha, Castilla y León, Cataluña, Comunidad Valenciana, Extremadura,
Galicia, Comunidad de Madrid, Región de Murcia, Navarra (Comunidad Foral de Navarra),
País Vasco, La Rioja, Ceuta, Melilla. The short form is what she must type; the long form is
accepted.

### 6.5 Voice

Pre-recorded clips with the Mac's "Mónica" voice, generated by the same script as Sophie
(`npm run audio`): every province and comunidad name, plus a handful of prompts ("Toca…").
The name is spoken on the Ver step and when the answer is revealed. Hearing the name helps it stick.
On by default; a switch in the parents' corner. The generated clips are committed to the repo,
as in Sophie, so building and deploying don't need a Mac voice.

### 6.6 Screens

- **Inicio:** her map (§5.7), "Practicar" (big), "Reto", racha, and a hidden parents' door
  (hold bottom-left corner 3 s, as in Sophie).
- **Practicar:** the card on top/left, the map taking most of the screen, the keyboard when typing.
- **Resumen** at the end of a session.
- **Padres:** progress per comunidad (step of each card, box of mastered ones), open all chunks,
  set a card's step, "Exigir tildes", voice on/off, session length, reset, build date, IGN credit.

### 6.7 Look

Grown-up atlas feel: a paper-like background, each comunidad with its own clear colour, crisp map
lines, confident type. Nothing cute. The exact look is the builder's, with the frontend-design skill.

### 6.8 Tuning

All thresholds (session length, Leitner intervals, chunk-opening rule, Reto duration, how often the
"¿De qué comunidad es?" follow-up comes) live in `src/config.ts`.

### 6.9 Project, hosting, DNS

- New git repo in `/Users/nuez/Sites/alba`, GitHub repo `nuez/alba`, `docs/` committed.
- `npm run deploy` pushes `dist/` to `gh-pages` (Sophie's script). `public/CNAME` = `alba.nuezweb.com`.
- DNS at OVH: **CNAME `alba` → `nuez.github.io.`**, the same as Sophie. (The parent asked for an A
  record; a CNAME is GitHub's recommended setup for a subdomain and doesn't break if GitHub's IPs
  change. Builder's call, flagged to the parent.)
- HTTPS enforced in the GitHub Pages settings once the certificate is issued.

## 7. Testing

vitest for: answer matching (accents, alternatives, articles), the ladder rules, Leitner scheduling,
chunk opening, session composition, the store's saving and migrating. The map JSON is checked for
50 provinces + Ceuta + Melilla, each with a comunidad. The app is then checked by hand in Chrome at
tablet size.

## 8. Left to the builder

- Code structure (following Sophie's `screens/ state/ ui/ data/` layout).
- The exact trick for each comunidad (parent reviews).
- Visual design within §6.7.
- How the distractors are picked beyond "same comunidad first".
