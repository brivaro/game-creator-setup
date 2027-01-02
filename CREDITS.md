# Créditos y licencias — Summer Tide

Se actualiza el mismo día que entra un recurso.

## Referencias de control de calidad

Las 104 capturas de Summer Tide en `game/refs/06_qa/` (58 de las series A–C, 40 de la D y 6 de la E) son material propio aportado por el autor del proyecto para documentar incidencias. Se conservan sin editar para revisión interna, fuera de la importación de Godot y del material promocional.

## Motor
- **Godot Engine 4.8** — MIT. Incluye **Jolt Physics** — MIT. Plantillas x86_64 de [Godot 4.8 estable](https://github.com/godotengine/godot-builds/releases/tag/4.8-stable) para la exportación local de Windows.

## Recursos de terceros

| Recurso | Autor | Licencia | Origen | Dónde |
|---|---|---|---|---|
| Texturas de asfalto, adoquín, grava, madera, madera oscura, estuco, hormigón, arena, hierba, teja, corteza, metal, chapa y tierra de bosque (1K); `cobble_height.png` se calcula aquí a partir de su mapa de normales | Poly Haven | CC0 1.0 | polyhaven.com/textures | `assets/textures/pbr_cc0/` |
| Shippori Mincho | FONTDASU | SIL OFL 1.1 | Google Fonts | `assets/fonts/`, con su licencia |
| Noto Sans | Google | SIL OFL 1.1 | Google Fonts | `assets/fonts/`, con su licencia |

## Recursos propios

| Recurso | Cómo se hace |
|---|---|
| Terreno, edificios, tren, objetos, plantas, animales y personajes | Código: `tools/world/` |
| El Revisor, manos y brazos | Escultura por código: `tools/world/conductor.mjs` |
| Texturas de guijarros, azulejos, billetes, agua, cáusticas, ruido, nubes, hojas y paja de techar | Código: `tools/world/textures.mjs` |
| Láminas del cuaderno | Vistas del propio juego con filtro de acuarela: `tools/world/preview/` |
| Ambientes y efectos | Síntesis por código: `tools/world/audio.mjs` |
| Música | Composición original escrita para el juego: `tools/world/music.mjs`. No usa ni versiona obras ajenas |
| Sellos e iconos de logros | Dibujo por código: `tools/world/preview/stamps.html` |
| Pasos | Síntesis por código: `tools/generate_foley_audio.py` |

## Uso de IA (Steam, sección 3)

- **Programación, generadores y documentación:** hechos con ayuda de un asistente de IA.
- **Contenido que ve el jugador:** los modelos, texturas, láminas, sonidos, música y textos salen de programas y guiones escritos con ese asistente y dirigidos por el autor. No se han usado generadores de imagen, voz ni música. Al rellenar el cuestionario, **conviene declararlo como contenido pregenerado** y describirlo así; confirma la redacción con las normas vigentes de Steamworks.
- **Traducciones:** hechas con el asistente a partir del español y el inglés, sin revisión humana todavía.
- **Contenido generado durante la partida:** ninguno.
- **Voces:** no hay. Si se añaden, se apunta aquí el intérprete, o el modelo, la versión y la licencia.
- **Imágenes de `game/refs/`:** solo de referencia. No se distribuyen con el juego.

## Nombres
Líneas, estaciones, bebidas y carteles son inventados. No aparece ninguna marca real.

## Elementos procedurales del viaje

Vagón, túnel, barcas, granja, puente de la acequia, llaves, manos, figura del espejo, camisa, mangas, pantalón y calzado, postes y cuerdas de los arrozales, silueta lejana del árbol grande y revisión del maullido sintético. Recursos propios generados con código del proyecto en tools/world/props.mjs, kit.mjs, regions.mjs, vegetation.mjs y audio.mjs con asistencia de Codex (OpenAI). Se reutilizan los materiales del proyecto. Las capturas son renderizados del mundo generado.
