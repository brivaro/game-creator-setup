# Generador del mundo

Node 22 o posterior, sin dependencias. Todo se ejecuta desde la raíz del proyecto.

| Quiero | Edito | Ejecuto |
|---|---|---|
| Mover un camino, un capítulo o la hora | `tools/world/layout.mjs` | `node tools/world/build.mjs` |
| Cambiar una zona o su decorado | `tools/world/regions.mjs` | lo mismo |
| Crear una pieza nueva de decorado | `tools/world/kit.mjs` | lo mismo |
| Crear un objeto que se coge o se mueve | `tools/world/props.mjs` | lo mismo |
| Mejorar algo que se ve de cerca, o el decorado de un interior | `tools/world/details.mjs` | lo mismo |
| Personas vivas y sus manos | `tools/world/people.mjs`, `tools/world/hands.mjs` | lo mismo |
| Rótulos, carteles y letra pequeña | `tools/world/glyphs.mjs` | lo mismo |
| Un lugar con mecánica: baño, escuela, viaducto, vehículos | `tools/world/places.mjs` | lo mismo |
| La forma, los huesos o las poses del Revisor | `tools/world/conductor.mjs` | lo mismo |
| Colocar una nota, un puzle, un disparador | `tools/world/story.mjs` | lo mismo |
| Cambiar un material o la luz de una hora | `tools/world/materials.mjs`, `tools/world/tod.mjs` | lo mismo |
| Plantas, árboles y rocas | `tools/world/vegetation.mjs` | lo mismo |
| Un ambiente o efecto | `tools/world/audio.mjs` | `node tools/world/audio.mjs <nombre>` |
| La música | `tools/world/music.mjs` | `node tools/world/music.mjs <pieza>` |
| Los sellos | `tools/world/preview/stamps.html` | `node tools/world/preview/shot.mjs assets/world/stamps --stamps` |
| Un texto | `config/i18n/strings.csv` | nada: se lee al arrancar |

- `build.mjs --fast` omite la oclusión horneada. `--keep-scenes` conserva las escenas de `src/world/regions/` retocadas a mano en el editor.
- `node tools/world/check.mjs` valida el mundo. Termina con «mundo válido». `node tools/world/reach.mjs` comprueba interiores, alcance de la mano y objetos que flotan. Termina con «alcance correcto».
- `node tools/world/timeline.mjs` lista los sucesos por metro. `node tools/world/aim.mjs` calcula los giros para llevar una mano del Revisor a un punto.
- `node tools/world/preview/shot.mjs <carpeta> '<filtro>' --w=1280 --h=720` guarda capturas de las cámaras cuyo nombre encaje. Las cámaras están en `CAMS`, en `scenes.mjs`.
- `node tools/world/preview/walk.mjs 40`, después de generar, añade cámaras `w0004`, `w0044`… cada 40 m y señala los tramos pobres. Se capturan con el filtro `'^w'`.
- `node tools/world/preview/shot.mjs assets/world/diary --art --w=900 --h=756` rehace las láminas del cuaderno.
- `node tools/world/preview/gallery.mjs [steam|refs|arte]`, después de generar, rehace todas las imágenes del proyecto. Cada escena está en `S`, con su decorado. Las funciones para montarlas están en `stage.mjs`; cómo usarlas, en [probar con WebGL](probar-con-webgl.md).
- `python3 tools/gdcheck.py <extension_api.json>` comprueba scripts y escenas.

Lo que hay en `assets/world/`, `assets/materials/` y `src/world/regions/` es resultado del generador: se cambia en la fuente y se vuelve a generar.
