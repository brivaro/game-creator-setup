# La música de Summer Tide

Todas las piezas son originales y nacen de cuatro notas: **La, Mi, Do, Sol**, la canción de las campanas de Mio.

| Pieza | Dónde suena | Carácter |
|---|---|---|
| `theme` | Menú, tren hasta el túnel y segunda mitad del puente | Piano de fieltro, 62 pulsos. El tema de Mio |
| `fields` | Arrozales | Cuerda pulsada, flauta y bajo. Andar sin prisa |
| `dusk` | Puerto, escalera y calle | Vals de caja de música que olvida notas |
| `house` | Casa de Mio | Tres notas y mucho hueco |
| `hunt_low`, `hunt_mid`, `hunt_high` | Laberinto, bajada y túnel | Tres capas que suenan a la vez |
| `shrine` | Santuario | Flauta en escala antigua y campana grave: aquí él no entra |
| `sea` | Última estación | El tema, a medio recordar |
| `end_give`, `end_board`, `end_ask` | Cada final | El tema completo, con tres sentidos |
| `solved` | Al resolver un puzle | Las cuatro campanas, deprisa |

## Cómo se adapta

- Cambia sola según los metros andados, con un fundido de 3,5 segundos.
- **En la persecución**, las tres capas van sincronizadas y cada una se abre según lo que haga el Revisor. Tranquilo: solo la grave. Si sospecha o busca: entra el violonchelo con el ritmo de su picabilletes. Si te persigue: tambores y metales. Sube deprisa y baja despacio.
- **Cuando él se para a escuchar, la música calla.** Es la señal para quedarte quieto.
- Tras la campana de las 17:42 hay silencio, para que el tren del mar llegue solo.

Las zonas se eligen en `ambience`, dentro de `tools/world/godot.mjs`. La mezcla está en `HUNT_MIX`, en `src/core/audio_manager.gd`.

## Tres formas de cambiarla

**1. Retocar la partitura.** Está en `tools/world/music.mjs`, en letras: `A4/2` es un La de dos tiempos, `-/1` un silencio, `!` más fuerte y `?` más suave. Cambia notas, `bpm`, `gain` (volumen del instrumento) o `wet` (eco) y ejecuta:

```bash
node tools/world/music.mjs dusk
```

**2. Abrirla en un programa de música.** Los `.mid` de esta carpeta se abren en GarageBand, Reaper, MuseScore, FL Studio o cualquier otro, con cada instrumento en su pista. Ponles tus sonidos y exporta en WAV.

**3. Poner otra grabación.** Guárdala como `assets/world/audio/mus_<pieza>.wav` y no vuelvas a generar esa pieza. Los bucles tienen que empezar y acabar en el mismo punto. Las tres `hunt_*` deben durar exactamente lo mismo.

Si la grabación es de otra persona, hace falta su licencia para venderla con el juego. Una versión de una canción conocida también la necesita. Se apunta en `CREDITS.md`.
