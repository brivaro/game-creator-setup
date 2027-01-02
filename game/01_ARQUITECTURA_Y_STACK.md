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
  seat.mjs        asienta el mundo: alarga bases, baja lo que casi toca y posa cada mata en el terreno
  planes.mjs      separa unas de otras las caras que caen en el mismo plano, en cualquier orientación
  pieces.mjs · pieces3d.mjs   piezas sueltas en varios hilos, y cada malla partida en sus piezas
  props.mjs       lista de objetos que se cogen o se mueven
  clutter.mjs     trastos de una casa y un pueblo japoneses: botellas, cajas, aperos, cocina, muebles
  plants.mjs      plantas de maceta, con tallo, hojas y tierra
  lost.mjs        lo que perdieron los cinco viajeros, la moneda y las puertas de las zonas de atrás
  alley.mjs       callejón detrás de la calle y cuarto de la caldera
  farm.mjs · works.mjs · market.mjs · school.mjs · depot.mjs   casona de la noche, bajo el puente, lonja, música y patio, depósito
  fin_camino.mjs · fin_puente.mjs · fin_calle.mjs · fin_casa.mjs · fin_mar.mjs   vida y detalle de cada tramo
  farewell.mjs    las pisadas y el cuarto final
  details.mjs     lo que se mira de cerca: espantapájaros, telescopio, billete, papeles, expendedora, cabina, puesto, parada, oficina, muelle, interior del vagón
  people.mjs      Mio y la criatura del verano: cara, pelo, ropa
  faces.mjs · riders.mjs   caras de malla limpia, los cinco viajeros y Mio en el tren
  self.mjs        tú: figura entera del modo foto, y cabeza y brazos del espejo
  decimate.mjs    aligera una escultura hasta su cupo de triángulos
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
  check.mjs · reach.mjs · flood.mjs · support.mjs · carpentry.mjs · flicker.mjs   validadores: mundo, alcance, huecos, apoyo, piezas a medias y parpadeos
  prove.mjs       todas las pruebas de una vez, con fotos de los avisos
  chunks.mjs      parte cada zona en trozos por tamaño y sitio, y le da a cada uno una sola malla de sombra
  cost.mjs        triángulos y llamadas de dibujo por el camino, en cada calidad
  guide.mjs       escribe en la guía dónde está cada cosa
  what.mjs · who.mjs · plan.mjs   qué pieza hay en un punto, qué código la crea y plano de lo que se pisa
  cache.mjs       con --fast no rehace lo que no ha cambiado
  preview/        visor WebGL con los mismos shaders, repaso del recorrido, tiras de movimiento y galería
        │
        ▼
assets/world/ · assets/materials/ · config/lighting_presets/ · src/world/regions/*.tscn
```

`tools/gdsim/` ejecuta los scripts del juego en Node y juega la campaña con un robot. `tools/work/` reparte el trabajo entre varias copias del proyecto y las une.

**Regla:** lo generado no se edita. Se cambia la fuente y se vuelve a generar. El generador conserva los UID de importación de modelos, objetos y regiones. Si se retira una pieza del catálogo, revisar los archivos obsoletos antes de exportar. Para retocar una escena de `src/world/regions/` en el editor y conservarla, genera con `--keep-scenes`. Añadir `--refresh-scene=apeadero` permite regenerar solo esa región y conservar el resto de escenas editadas.

## Código del juego

| Carpeta | Contenido |
|---|---|
| `src/core/` | Estado, eventos, guardado, perfil permanente, variación entre partidas, textos, transiciones, hora del día, audio |
| `src/world/` | `main` (menú, introducción, viaje, paseo y final), noche de la cosecha, recuerdo de la mano, elección y pisadas del final, tren, vegetación, lluvia, gata, animales, figuras vivas, puertas y disparadores |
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

**El Revisor** se divide en tres: `conductor.gd` decide, `conductor_figure.gd` mueve el esqueleto y `catch_scene.gd` hace la captura. Las poses vienen del generador en `assets/world/conductor.json`; Godot las mezcla y añade mirada, tics, dedos y peso. El abrigo (`conductor_coat.gd`), el farol (`pendulum.gd`) y los pies clavados al suelo (`limb_ik.gd`) se calculan a paso fijo. Cualquier escena lo usa con `ConductorFigure.build()`, `hold(pose)`, `watch(punto)` y `animate()`.

**Vehículos:** `Vehicle` es un objeto que se toca y que, mientras lo llevas, mueve al jugador con `drive()`.

**Idiomas:** cada columna de `strings.csv` es uno. Para añadir otro, se añade la columna y su nombre en `src/core/localization.gd`. El chino y el coreano, y parte del japonés, usan letras del sistema.

## Comandos

```bash
node tools/world/build.mjs                 # generar; --fast para iterar; --fast --story si solo cambia story.mjs o un objeto; --only=zona
node tools/world/check.mjs                 # suelo, paso libre, caras del revés → «mundo válido»
node tools/world/flicker.mjs [zona|pieza]  # caras en el mismo plano, en cualquier orientación → «nada parpadea»
node tools/world/reach.mjs                 # interiores, alcance de la mano y objetos que flotan → «alcance correcto»
node tools/world/flood.mjs [desde] [hasta] # vacíos, caídas, trampas, fugas y objetos inalcanzables → «mapa cerrado»
node tools/world/support.mjs [zona]        # esquinas, postes, cables y matas en el aire → «todo apoya»
node tools/world/carpentry.mjs [zona]      # postes que cuelgan, ventanas cortadas, muebles y caras a medias → «todo encaja»
node tools/world/prove.mjs --photos        # todo lo anterior a la vez, con una foto de cada aviso
node tools/world/who.mjs x y z [radio]     # qué línea de código crea lo que hay ahí
node tools/world/cost.mjs 40               # lo que cuesta dibujar cada tramo
node tools/world/guide.mjs --write         # rehace las tablas de la guía (game/08)
node tools/world/what.mjs zona x y z radio # piezas en un punto
node tools/world/plan.mjs x0 z0 x1 z1 s0 s1 salida.png   # plano de lo que se pisa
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
node tools/gdsim/run.mjs <extension_api.json> gameplay_rules story_zones   # suites sin motor
node tools/gdsim/campaign.mjs <extension_api.json> --end=give|board|ask|home --under --market --school --back --seed=N --diff=N
node tools/gdsim/campaign.mjs <extension_api.json> --voices                # frases que se repiten o llegan tarde
node tools/world/preview/motion.mjs --check                                # el Revisor no patina ni estalla a 30, 60 y 144 pasos
python3 tools/add_strings.py textos.txt    # añadir textos en los nueve idiomas
python3 tools/export_vo_script.py          # hoja de voces

godot --headless --path . --import
godot --headless --path . --script .agents/skills/godot-gdscript/assets/check_scripts_compile.gd
godot --headless --path . --script res://src/tests/compile_shaders.gd
godot --headless --path . --script res://src/tests/test_ui_layout.gd
godot --headless --path . --script res://src/tests/test_gameplay_rules.gd
godot --headless --path . --fixed-fps 60 --script res://src/tests/test_story_zones.gd
godot --path . --script res://src/tests/benchmark.gd                       # media, p95, CPU y GPU en cada calidad
```

Las técnicas están contadas en las skills propias que enumera `AGENTS.md`. Para ver un cambio, lo normal es un guion corto con `tools/world/preview/stage.mjs`: está explicado en `.agents/skills/godot-seamless-world/references/probar-con-webgl.md`.

En Windows, `godot --headless --export-pack "Windows Desktop" build/win/SummerTide.pck` crea el paquete local. Se ejecuta con `godot --main-pack build/win/SummerTide.pck`. Para generar el ejecutable independiente usar `godot --headless --export-release "Windows Desktop" build/win/SummerTide.exe`. En este equipo las plantillas están aisladas en build/qa/Godot/export_templates/4.8.stable. Para exportar, apuntar APPDATA a la ruta absoluta de build/qa solo en el proceso de prueba. Entregar el EXE con su PCK.

Al exportar, el filtro de recursos incluye `*.json` y `*.csv`: Godot convierte el CSV en recursos Translation comprimidos. Consultar cada clave con get_message. Ejecutar el control del paquete desde build/win, porque desde la raíz se puede leer el CSV suelto y ocultar un error de exportación.

## Herramientas

- En el PC: Godot, Blender y los servidores `godot-ai` y Blender MCP.
- En cualquier equipo con Node y Chrome: generador, validador y visor.
- `assets/world/` se guarda en Git como ficheros normales. El resto de binarios usa Git LFS.
- `pack_project.py` lleva el proyecto a otro equipo en varios `.txt` de 25 MB, dentro de `<proyecto>-txt`. Al recomponer avisa si falta una parte o llega dañada.

| Orden | Qué hace |
|---|---|
| `pack` | Empaqueta lo que hay |
| `pack fresh` | Regenera el mundo, las láminas, los sellos y **todas las imágenes de Steam**, y empaqueta |
| `pack source` | Solo la fuente, unos pocos MB. El otro equipo genera el resto, con Node 22 y Chrome |
| `unpack <carpeta de partes> [proyecto anterior]` | Recompone en una carpeta nueva. Del anterior trae lo que no viaja: el preset de exportación, los ajustes locales, el complemento `godot_ai` y los binarios de Git LFS |

**En el PC:** `unpack` con la carpeta anterior, mover su `.git` a la nueva, `godot --headless --path . --import` y abrir. Así Git enseña exactamente lo que ha cambiado.
