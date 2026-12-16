# Flashcards instead of the ladder

Status: approved by the parent in chat, 2026-12-16. Replaces §5.2 (the ladder), §5.3's trigger for
list rounds and the chunk unlocking of `2026-12-16-provincias-design.md`; the rest of that spec stands.

## Why

The class test is on Thursday 17 December: "el mapa de las Comunidades Autónomas con las provincias",
almost certainly a blank map where she writes the names. The 7-step ladder was too slow (provinces
only after the nine single-province places reached step 3, at most three steps a session) and half
of it was pointing, the reverse of what the test asks. The parent asked for flashcards, with the map
kept as the picture.

## What she does

- **Front:** the map with one place lit. Comunidad cards and single-province comunidades on the
  whole of Spain; a province zoomed to its comunidad; Ceuta and Melilla zoomed to themselves.
  "¿Qué provincia es?" / "¿Qué comunidad es?" / "¿Qué ciudad autónoma es?" and one button,
  **Dar la vuelta**.
- **Back:** the name written on the map and spoken; the subtitle (comunidad, number of provinces);
  for a comunidad, its provinces listed; the trick box. Two buttons: **No me la sabía** and
  **Me la sabía**.
- **No me la sabía:** the card comes back 3–5 cards later.
- **Me la sabía:** a new card counts one in a row and comes back 5–8 cards later; the second time in a
  row (counted across sessions) it is known: Leitner box 0, due tomorrow, painted on her map.
  A known card that is due and she knows moves up a box; one she doesn't know goes back to new,
  still painted.
- **Order:** due reviews first, then the deck one comunidad at a time — the comunidad card first,
  then its provinces — big and single-province comunidades interleaved so provinces come first:
  Canarias, Asturias, Extremadura, Cantabria, Aragón, La Rioja, País Vasco, Navarra, C. Valenciana,
  Madrid, Cataluña, Murcia, Galicia, Baleares, Castilla-La Mancha, Ceuta, Andalucía, Melilla,
  Castilla y León. Everything is open; no chunks.
- **Spelling (Lista):** as soon as every province of a multi-province comunidad has been known at
  least once (or is known), and she has had a card of it in this session, the next card is that
  comunidad's list round: she types its provinces (existing Lista screen). A name typed without its
  tilde counts, and its slot shows the tilde highlighted. Once per comunidad per session.
- **Reto:** unchanged (60 s, four names for a lit place, on known cards). The earlier idea of a
  flashcard race was dropped: a self-graded race measures nothing.
- **Summary:** cards seen, how many she knew, newly painted.
- **Parents' corner:** per card Nueva / Una vez / Sabida (caja n); the "abrir todas" switch and the
  groups note go. Default session 40 cards or 10 minutes.

## Builder's calls

- `CardState.step` now counts "known in a row" (0–1) for a card not yet known; old saved steps ≥ 2
  graduate on her next "Me la sabía".
- The "¿De qué comunidad es?" follow-up goes: the back of every card says the comunidad.
- Dead ladder code (questionFor, isRightTap, comunidadOptions, openChunks, STEP_NAMES, followUp) goes.
