# AGENTS.md

## Project summary and core loop
Elegís un desafío, jugás una ronda corta de 30 a 60 segundos sumando puntos y combos, ves tu puntaje con aplausos y el ranking online, y volvés a intentar para superar tu récord.

## How to play / controls
Elegí uno de los cuatro desafíos en el menú: Dirigir (arrastrá la batuta siguiendo el compás), Reconocer instrumentos (escuchá y tocá el correcto), Ritmo (tocá las notas cuando pasan por la línea dorada) o Desafío sinfónico (memorizá y repetí secuencias de instrumentos). Sumá puntos y combos para escalar en el ranking online.
Controls: Toque y arrastre con un dedo. Tocá los botones del menú, las tarjetas de instrumentos y los carriles de notas. Arrastrá para mover la batuta. Botón 🔊 para silenciar y botón 👤 para cambiar tu nombre.

## Important files
- `/index.html` — entry point: importmap, canvas/DOM shell, script bootstrap
- `/rosebud-game-defaults.css` — project file
- `/rosebud-game-defaults.js` — game module
- `/instant_db_config.js` — InstantDB multiplayer configuration
- `/instant_db.md` — project notes
- `/art_direction.md` — visual direction used for generated art
- `/sound_direction.md` — audio direction used for generated sound
- `/main.js` — game bootstrap and main loop

## Assets and audio
Images: `assets/bg-aula.webp`, `assets/bg-concierto.webp`, `assets/bg-ensayo.webp`, `assets/char-alumna.webp`, `assets/char-director.webp`, `assets/char-profe.webp`, `assets/ic-cello.webp`, `assets/ic-clarinete.webp`, `assets/ic-flauta.webp`, `assets/ic-timbal.webp`, `assets/ic-trompeta.webp`, `assets/ic-violin.webp`
Audio: `assets/audio/acierto.mp3`, `assets/audio/aplausos.mp3`, `assets/audio/musica.mp3`
Sound direction: - Música: orquestal alegre y juvenil, en loop - Efectos: acierto brillante y aplausos de concierto
Playback note: reference media as `assets/...`; browsers start audio only after the first user gesture.

## Notes for future edits
Para cambiar los personajes de ejemplo por las caricaturas reales, reemplazá assets/char-director.webp, char-alumna.webp y char-profe.webp (PNG/WebP con fondo transparente, cuerpo entero) o editá el array CHARACTERS en main.js. Los puntajes se guardan en el namespace 'scores' de InstantDB con los campos {name, game, score, timestamp}, y el récord local en localStorage. drawCover recorta la franja central de los fondos porque traen márgenes blancos. El juego está pensado para pantalla vertical.

## Final validation status
Static: 0 blocking, 5 advisory; overall clean. Runtime behavior was not checked during generation.
Finished via the `finish` tool.
