# Arte del juego

Copia ordenada de las piezas propias, para reutilizarlas en tienda, redes, camisetas o el próximo juego.

| Carpeta | Qué hay |
|---|---|
| `revisor/` | 16 imágenes: cara, perfil, boca, captura, espalda y nueve gestos |
| `personas/` | 6 retratos de Mio y de la criatura del verano: de cerca, enteras y de espaldas |
| `sellos/` | Los 8 sellos de lugar y los 3 de final, 640 px con transparencia. Sin letras: el nombre lo escribe el juego |
| `logros/` | Los 11 iconos de logro de 256 px y su versión sin conseguir |

En otros sitios del proyecto:

| Pieza | Dónde | Se cambia en |
|---|---|---|
| Láminas del cuaderno en acuarela | `assets/world/diary/` | `tools/world/story.mjs`, `ARTS` |
| Capturas y portadas de tienda | `game/steam/` | `tools/world/preview/gallery.mjs` |
| Partituras y MIDI | `game/music/` | `tools/world/music.mjs` |
| Billetes, azulejos, guijarros y nubes | `assets/world/tex/` | `tools/world/textures.mjs` |

Para rehacer esta carpeta después de `build.mjs`:

```bash
node tools/world/preview/gallery.mjs arte
```

Los sellos se dibujan en `tools/world/preview/stamps.html`. El juego usa los de `assets/world/stamps/`; los de aquí son copia.
