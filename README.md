# Provincias de España

A Spanish app to learn the **comunidades autónomas and the 50 provincias of Spain by heart**, made for Alba (10). It's the sister app of `../sophie`.

Live at **https://alba.nuezweb.com**.

How it teaches (details in `docs/superpowers/specs/2026-12-16-provincias-design.md`):
- **One comunidad at a time.** It starts with the seven one-province comunidades and ends with Andalucía and Castilla y León. The next group opens once she's well on the way with the current one.
- **The map is the anchor.** Each province is lit up with the yellow highlighter on the map.
- **Hints that fade.** Each card goes through these steps: Ver → Señalar (tap it) → Elegir (one of 4 names) → Pistas (`J _ _ _`) → Primera (`J…`) → Sola → Mapa mudo (the whole blank map, with pinch-zoom). A right answer moves the card one step up, a wrong one moves it one step down, and the card comes back 3 to 5 cards later.
- **Spaced repetition.** Once she has mastered a card, it comes back after 1, 3, 7, 14 and 30 days.
- **Lista rounds** ("Galicia tiene 4 provincias") and a **¿De qué comunidad es?** follow-up question.
- **Tricks** for every comunidad. She can write her own, and hers is shown instead of the app's.
- **Her map.** On the home screen her map of Spain colours in as she masters provinces, and a finished comunidad gets a bold outline. The **Reto** (as many as she can in 60 seconds) opens once 10 provinces are coloured in.

## Run it on your computer

```bash
npm install
npm run dev        # http://localhost:5173 (also on your local network, for the tablet)
npm test           # learning rules, answer checking, map, screens
npm run build      # production build in dist/
```

## Publish a new version

```bash
npm run deploy     # builds and pushes dist/ to the gh-pages branch → https://alba.nuezweb.com
```

GitHub Pages serves the `gh-pages` branch. The custom domain comes from `public/CNAME` plus a DNS record at OVH: `alba CNAME nuez.github.io.`

## Install it on the Android tablet

Open https://alba.nuezweb.com in **Chrome**, then tap ⋮ → **Añadir a pantalla de inicio / Instalar aplicación**. Open it once while online. After that it also works offline.

Progress is saved only on that tablet, in that browser.

## Parents' corner

**Hold the bottom-left corner of the home screen for 3 seconds.** From there you can:
- see and change the step of every card
- turn on "Exigir tildes" (a missing accent then counts as wrong; it is off by default and shown as a hint)
- turn the voice off
- open all comunidades at once
- set the session length
- start over

## Changing things

- Names, accepted alternative names, colours and groups: `src/data/spain.ts`
- Tricks: `src/data/tricks.ts`
- Thresholds (session length, review intervals, Reto): `src/config.ts`
- The map: `npm run map` re-projects `es-atlas` (IGN data) into `src/map/shapes.json`
- The voice: `npm run phrases` regenerates `src/audio/phrases.json` from the names, then `npm run audio` records the new clips with the Mac's "Mónica" voice (needs macOS and `ffmpeg`)

Map data: © Instituto Geográfico Nacional, via [es-atlas](https://github.com/martgnz/es-atlas).
