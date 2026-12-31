# 01 — Arquitectura

## Motor y ajustes

- **Godot 4.8-stable**, GDScript con tipos, Forward+, Direct3D 12 en Windows y Vulkan en Linux.
- **Física:** Jolt a 60 Hz con interpolación.
- **Imagen:** AgX, MSAA 4x más SMAA, sombras de contacto, oclusión con rebote. Sin TAA, porque deja estelas en la hierba.
- **Presupuesto:** 1080p a 60 fps en un PC medio (16,6 ms). El equipo de desarrollo es una RTX 4060: se mide siempre con margen.

## Un mundo generado

El mundo no está dibujado a mano en el editor: lo escribe un programa a partir de datos.

```text
tools/world/  (Node 22, sin dependencias)
  layout.mjs      recorrido, caminos, explanadas, laberinto, capítulos y horas
  terrain.mjs     relieve, mar y suelo físico
  kit.mjs         piezas: casas, torii, tren, losas, vallas, árboles
  regions.mjs     montaje de cada zona
  props.mjs       lista de objetos que se cogen o se mueven
  details.mjs     lo que se mira de cerca: espantapájaros, telescopio, billete, papeles, expendedora, cabina, puesto, parada, oficina, muelle, interior del vagón
  people.mjs      Mio y la criatura del verano: cara, pelo, ropa
  hands.mjs       manos humanas: las de quien juega, las de Mio y las de la criatura
  glyphs.mjs      letras por trazos, carteles ilustrados y letreros de estación
  places.mjs      lugares con mecánica: viaducto, altavoces, escuela, baño, bici, vagoneta, señal
  vehicles.mjs    la camioneta de la mudanza
  sculpt.mjs      escultura por campos de distancia, mallas con esqueleto
  conductor.mjs   el Revisor: huesos, escultura y poses
  story.mjs       dónde está cada nota, puzle, animal y disparador; cámaras de las láminas
  vegetation.mjs  bosque, hierba, flores y rocas
  materials.mjs · tod.mjs · textures.mjs
  audio.mjs       ambientes y efectos · music.mjs   partituras, música y MIDI · synth.mjs   lo que comparten
  godot.mjs       escribe escenas, materiales e importaciones de Godot
  check.mjs       validador
  preview/        visor WebGL con los mismos shaders y repaso del recorrido
        │
        ▼
assets/world/ · assets/materials/ · config/lighting_presets/ · src/world/regions/*.tscn
```

**Regla:** lo generado no se edita. Se cambia la fuente y se vuelve a generar. El generador conserva los UID de importación de modelos, objetos y regiones. Si se retira una pieza del catálogo, revisar los archivos obsoletos antes de exportar. Para retocar una escena de `src/world/regions/` en el editor y conservarla, genera con `--keep-scenes`. Añadir `--refresh-scene=apeadero` permite regenerar solo esa región y conservar el resto de escenas editadas.

## Código del juego

| Carpeta | Contenido |
|---|---|
| `src/core/` | Estado, eventos, guardado, perfil permanente, variación entre partidas, textos, transiciones, hora del día, audio |
| `src/world/` | `main` (menú, introducción, viaje, paseo y final), tren, vegetación, lluvia, gata, animales, puertas y disparadores |
| `src/player/` | Movimiento, cámara, farolillo, pasos y herramientas (piedras, silbato, amuleto) |
| `src/vehicles/` | Lo que se monta: base común, bici y vagoneta |
| `src/interact/` | Objetos, notas, palancas, secuencias, faroles, telescopio, teléfono, radios, señal, recuerdos y elección final |
| `src/stealth/` | El Revisor, su cuerpo, su visita a casa de Mio, apariciones y capturas, sustos, carracas, espejo, escondites y estatuas |
| `src/ui/` | HUD, visor de objetos, cuaderno, notas, cuaderno de sellos, modo foto, menús, ajustes y panel F3 |
| `src/tests/` | Pruebas sin ventana |
| `config/` | `tuning.gd` (todos los números), luces por hora y textos |

**Cómo se comunican.** Los objetos ponen **banderas** en `GameState` («`station_open`»). Puertas, luces y apariciones escuchan esas banderas. Nadie llama directamente a la interfaz ni al sonido: se emiten señales por `EventBus`.

**La hora y el sonido** dependen de los metros recorridos, con un suavizado para que no salten si el jugador corre.

**Guardado:** `user://save_v2.json`, con versión y escritura segura. Se guarda en 14 puntos del recorrido y al superar los obstáculos principales. La posición al continuar es la del último punto seguro. La semilla y las banderas se restauran antes de construir los puzles. La primera mirada completa por el telescopio guarda scope_used. La llegada del tren del mar distingue entre tren en marcha y tren ya detenido con el Revisor en el andén. Los ajustes van aparte, en `user://settings_v1.json`, y los sellos y finales vistos, en `user://profile_v1.json`.

**Variación entre partidas:** `RunVariation` da a cada pieza una elección estable a partir de una semilla guardada con la partida. La primera partida usa siempre la opción cero. Las pistas escritas y las soluciones salen de los mismos datos, así que no pueden contradecirse. Un texto con versión `.again` la usa quien repite.

**El Revisor** se divide en tres: `conductor.gd` decide, `conductor_figure.gd` mueve el esqueleto y `catch_scene.gd` hace la captura. Las poses vienen del generador en `assets/world/conductor.json`; Godot las mezcla y añade mirada, tics, dedos, faldón y farol. Cualquier escena lo usa con `ConductorFigure.build()`, `hold(pose)`, `watch(punto)` y `animate()`.

**Vehículos:** `Vehicle` es un objeto que se toca y que, mientras lo llevas, mueve al jugador con `drive()`.

**Idiomas:** cada columna de `strings.csv` es uno. Para añadir otro, se añade la columna y su nombre en `src/core/localization.gd`. El chino y el coreano, y parte del japonés, usan letras del sistema.

## Comandos

```bash
node tools/world/build.mjs                 # generar (unos 13 s); --fast para iterar
node tools/world/check.mjs                 # validar el mundo
node tools/world/reach.mjs                 # interiores, alcance de la mano y objetos que flotan
node tools/world/timeline.mjs              # qué pasa en cada metro
node tools/world/check_audio.mjs           # sonidos rotos
python3 tools/check_strings.py             # textos en los nueve idiomas
node tools/world/preview/shot.mjs build/shots '.'   # cámaras fijas sin motor
node tools/world/preview/walk.mjs 40       # repaso: cámaras cada 40 m y tramos vacíos (tras build)
node tools/world/audio.mjs [nombre]        # ambientes y efectos
node tools/world/music.mjs [pieza]         # música y MIDI (ver game/music)
node tools/world/preview/shot.mjs assets/world/stamps --stamps   # sellos
node tools/world/preview/gallery.mjs       # todas las imágenes: steam, refs o arte
python3 tools/gdcheck.py <extension_api.json>       # scripts y escenas sin motor
python3 tools/export_vo_script.py          # hoja de voces

godot --headless --path . --import
godot --headless --path . --script .agents/skills/godot-gdscript/assets/check_scripts_compile.gd
godot --headless --path . --script res://src/tests/compile_shaders.gd
godot --headless --path . --script res://src/tests/test_ui_layout.gd
godot --headless --path . --script res://src/tests/test_gameplay_rules.gd
godot --headless --path . --fixed-fps 60 --script res://src/tests/test_story_zones.gd
```

Para ver un cambio, lo normal es un guion corto con `tools/world/preview/stage.mjs`: está explicado en `.agents/skills/godot-seamless-world/references/probar-con-webgl.md`.

En Windows, `godot --headless --export-pack "Windows Desktop" build/win/SummerTide.pck` crea el paquete local. Se ejecuta con `godot --main-pack build/win/SummerTide.pck`. Para generar el ejecutable independiente usar `godot --headless --export-release "Windows Desktop" build/win/SummerTide.exe`. En este equipo las plantillas están aisladas en build/qa/Godot/export_templates/4.8.stable. Para exportar, apuntar APPDATA a la ruta absoluta de build/qa solo en el proceso de prueba. Entregar el EXE con su PCK.

Al exportar, el filtro de recursos incluye `*.json` y `*.csv`: Godot convierte el CSV en recursos Translation comprimidos. Consultar cada clave con get_message. Ejecutar el control del paquete desde build/win, porque desde la raíz se puede leer el CSV suelto y ocultar un error de exportación.

## Herramientas

- En el PC: Godot, Blender y los servidores `godot-ai` y Blender MCP.
- En cualquier equipo con Node y Chrome: generador, validador y visor.
- `assets/world/` se guarda en Git como ficheros normales. El resto de binarios usa Git LFS.
- `pack_project.py` lleva el proyecto a otro equipo en varios `.txt` de 25 MB, dentro de la carpeta `<proyecto>-txt`. Al recomponer avisa si falta una parte o llega dañada. Con `pack source` viaja solo la fuente, unos 2 MB: las texturas descargadas se copian del proyecto anterior y el resto se genera en el otro equipo, con Node 22 y Chrome. Si el de origen no tiene Git LFS, al recomponer se indica la carpeta anterior del proyecto y rellena las fuentes y los pasos desde ahí.
