# 06 — Roadmap por Fases, Criterios "Done" y Journal

*Ritmo inicial acordado:* **`Arcade` (≤8 pasadas para el prototipo jugable F1–F2)**, luego iterar tras probarlo manualmente.

## Plan por Fases

### Fase 0 — Setup y Moodboard (`game/refs/`)
- [x] Instalar Godot `4.8-stable` (Standard), Git LFS (`3.7.1`), Node, `uv` (`0.14.0`), `hi-godot/godot-ai v4.6.7`, Blender `5.3.1` y `blender` MCP (`addon 2.11`).
- [x] Verificar versiones exactas en local y actualizar `AGENTS.md` / `game/01`.
- [x] Guardar capturas/moodboard inicial (20 imágenes + `REFERENCIAS.md` + `.gdignore`) dentro de `game/refs/`.
- [x] Configurar Jolt Physics + interpolación física + `AgX` + commits iniciales en Git.

### Fase 1 — Graybox + 3C (Prototipo Jugable Rápido)
- [ ] Bloqueo en geometría simple (cajas/rampas/cilindros): Vagón tren → Apeadero → Cruce → Escalera.
- [ ] `PlayerController` pesado/táctico + `CameraRig` + `lean` (`Q`/`E`) + `crouch` (`C`) + `zoom` + `farolillo` (`F`) + `Diario` (`Tab`) legible con texto provisional.
- [ ] Debug `F3` (FPS, draw calls, nodos, salto capítulo, hora Día/Atardecer/Noche, sliders).
- **Done:** *Se siente táctil y con peso subir escaleras y mirar por el tren; 0 errores headless; capturas verificadas; commit Git.*

### Fase 2 — Vertical Slice (Prueba del *Riskiest Assumption*)
- [ ] 1 puzzle cotidiano completo (sin muro de texto) + 1 transición Día→Noche + 1 amenaza puntual básica (patrulla + detección con farolillo on/off + checkpoint).
- [ ] Primer pase de shader de agua con cáusticas en zona costera y cielo `AgX`.
- **Done:** *Validar si el juego da sensación nostálgica de día e inquietud real de noche; *grayscale value check* aprobado.*

### Fase 3 — Kit Modular Japonés (Blender 5.3.1) y Follaje
- [ ] Modelar y exportar GLB normalizados (`1u=1m`, pivotes base, colisiones simples): casas, muros, escaleras, barreras cruce, expendedora, buzón, *furin*, *torii*, puente, vagón de tren.
- [ ] Arrozales/hierba `MultiMeshInstance3D` (LOD, Voronoi clumping, viento 2D).
- **Done:** *<250 draw calls visibles, 1080p 60 FPS con margen amplio en RTX 4060 (perfilado orientado a gama media).*

### Fase 4 — Contenido Completo (5 Capítulos)
- [ ] Construir Capítulos 1 al 5, todos los puzzles, checkpoints, autoguardado `user://save_v1.json` y escena final.
- **Done:** *Se puede jugar de principio a fin sin bloqueos ni bugs de colisión.*

### Fase 5 — Audio, Guion ES/EN, UI *Anti-AI-Slop* y Accesibilidad
- [ ] 5 buses en dB, SFX CC0 (3+ variantes por superficie), música adaptativa y *sidechain ducking*.
- [ ] Guion completo ES/EN en `strings.csv` (+30% margen ancho UI); **v1 solo textos y subtítulos** (VO opcional más adelante: grabada o IA local con licencia comercial).
- [ ] Fuentes custom OFL (`Shippori Mincho` display + `Noto Sans` cuerpo/HUD), menús Título/Pausa/Ajustes (volúmenes, sensibilidad, *head-bob* 0–100%, *screen shake* 0–100%, *hold-vs-toggle*, invert Y, mando completo, daltonismo).
- **Done:** *Cero fuentes por defecto, cero strings fijos en código, subtítulos con hablante probados.*

### Fase 6 — QA, Optimización y Publicación (Steam + itch.io)
- [ ] 10 reinicios consecutivos comprobando que memoria/nodos vuelven al baseline.
- [ ] Prueba completa teclado+ratón y mando; *grayscale check* final de todos los capítulos.
- [ ] `CREDITS.md` completo (+ declaración Steamworks Sección 3 *Pre-Generated AI Audio* solo si se añaden voces IA).
- [ ] Export **Windows primero (Steam + itch.io)** limpio y prueba en carpeta aislada; Linux / Steam Deck más adelante.

## Journal de Sesiones
### Sesión 2026-12-28 — Bootstrap Godot 4.8 + Vertical Slice Graybox (F0–F2 base)
- **Hecho y validado estáticamente (sin binario Godot en contenedor cloud):**
  - `AGENTS.md`, `project.godot` (Godot 4.8 Forward+, Jolt Physics, 60 Hz + interpolación física, D3D12 en Windows, `multi_bounce_occlusion`, capas 3D con nombre, InputMap KB+mando sin conflictos), `default_bus_layout.tres` (5 buses + limiter + LPF en `Ambience`), `.gitignore`, `.gitattributes` (Git LFS), `CREDITS.md` y carpetas `game/refs/`.
  - `config/`: `tuning.gd` centralizado, `lighting_preset.gd` + 4 presets (`midday`, `dusk`, `night`, `dawn`), `i18n/strings.csv` (90 claves ES/EN).
  - `assets/shaders/`: `water_caustics.gdshader`, `grass_blades.gdshader`, `sky_stylized.gdshader`, `outline_subtle.gdshader`.
  - `src/`: autoloads (`EventBus`, `Localization`, `GameState`, `SaveSystem`, `AudioManager` con SFX procedurales placeholder + *ducking*, `SceneFlow`), `TimeOfDayController`, `PlayerController` + `CameraRig` + `LanternRig` + `FootstepDetector`, `Interactable` + `SurfaceTag` + puzzles (`TokenPickup`, `VendingMachine`, `FurinChime`, `StoneLantern`, `MirrorSeed`, `ChapterGate`), `AnomalyAI` (4 estados + cono F3) + `HideSpot`, `GrassField` (`MultiMeshInstance3D`), `ChapterBuilder` (Cap. 1–5 en graybox con métricas `1u=1m`), UI completa (`MainMenu`, `HUD`/diario/subtítulos, `PauseMenu`, `SettingsPanel`, `DebugOverlay` F3) y tests (`compile_shaders.gd`, `test_ui_layout.gd`, `agent_test_hooks.gd`).
- **Adelanto adicional listo para PC local:**
  - `assets/shaders/grayscale_check.gdshader` integrado en el overlay `F3` (+ botón `Reset Run (Ch1)`).
  - `src/world/ambient_vfx.gd` (polvo/polen de día, luciérnagas de noche y parpadeo del tubo fluorescente del Cap. 5).
  - `src/world/train_scenery.gd` (postes costeros en paralaje junto a la ventana del tren del Cap. 1).
  - `config/narrative/chapter_beats.gd` (manifiesto ES/EN de 14 líneas VO para Fase 5 + Steam Sección 3).
  - `tools/blender/build_modular_kit.py` (generador Blender 5.3.1 headless de `torii`, `stone_lantern_toro`, `japanese_mailbox_red` y `vending_machine_shiokaze` normalizados en GLB).
  - `src/tests/test_gameplay_rules.gd` (tests de `Tuning`, paridad CSV ES/EN, `ChapterBeats`, 10 reinicios y `save_v1`).
- **Pendiente de verificar en Windows 11 con Godot 4.8-stable + `hi-godot/godot-ai` v4 MCP:**
  1. `godot --headless --path . --import` y `godot --headless --path . --quit`
  2. `godot --headless --path . --script .agents/skills/godot-gdscript/assets/check_scripts_compile.gd`
  3. `godot --headless --path . --script res://src/tests/compile_shaders.gd`
  4. `godot --headless --path . --script res://src/tests/test_ui_layout.gd`
  5. `godot --headless --path . --script res://src/tests/test_gameplay_rules.gd`
  6. Playtest visual con `F3` (capturas Cap. 1–5, *grayscale check*, calibrar 3C, *head-bob*, agua y farolillo) antes de lanzar `blender --background --python tools/blender/build_modular_kit.py`.

### Sesión 2026-12-28 (PC Windows) — Verificación local, MCPs en vivo y decisiones cerradas
- **Entorno verificado en vivo:**
  - Godot **`4.8.stable.official.6b1d9928d`** (`C:\Users\brian\Downloads\GODOT\Godot_v4.8-stable_win64_console.exe`) + `hi-godot/godot-ai v4.6.7` MCP conectado (`47/47` herramientas, `readiness: ready`).
  - Blender **`5.3.1`** (`C:\Program Files\Blender Foundation\Blender 5.3\blender.exe`) + `blender` MCP conectado (`addon 2.11`, protocolo `23`, `up_to_date: true`, `telemetry_consent: false`, escena por defecto viva).
  - 5 checks headless iniciales de Godot 4.8 pasados con `EXIT: 0` (`214` scripts sin errores, `5` shaders compilados, `0` fallos UI, `0` fallos reglas). *(Re-ejecutar `test_ui_layout.gd` y `test_gameplay_rules.gd` tras actualizar `ui.title` / `i18n`).*
  - `game/refs/` listo con **20 imágenes** + `REFERENCIAS.md` + `.gdignore`.
- **Decisiones cerradas antes del playtest visual:**
  - Título en inglés: **`Summer Tide`** (el juego sigue siendo bilingüe ES/EN).
  - v1: **solo textos y subtítulos ES/EN**; voces opcionales más adelante (grabadas o IA local verificada).
  - Fuentes OFL planificadas (Fase 5): **`Shippori Mincho`** (display) + **`Noto Sans`** (cuerpo / HUD / subtítulos).
  - Export inicial: **Windows primero (Steam + itch.io)**.
- **Siguiente paso exacto (sesión limpia):**
  - Capturas en vivo Cap. 1–5 + **`Grayscale Value Check` (`F3`)** vía `godot-ai`, comparar contra `game/refs/`, diagnosticar 3C / iluminación 60-30-10 / shaders / sigilo / draw calls y validar manualmente antes de arrancar Fase 3 en Blender `5.3.1`.
- **Adelanto extra (2026-12-28 — refs completas + kit 12 GLB + guion VO):**
  - `game/refs/`: añadidas `env_01`–`env_06` (POV mediodía/atardecer/noche/amanecer), `mood_13_ui_diary_direction.jpg` y `mood_14_foliage_and_sky.jpg` (**20 referencias locales** catalogadas en `REFERENCIAS.md`).
  - `tools/blender/build_modular_kit.py`: ampliado de 4 a **12 módulos GLB** normalizados con filtro `--only`.
  - `tools/export_vo_script.py` + `game/GUION_VO_ES_EN.md`: hoja exportada de 14 líneas ES/EN (~63.8 s/idioma), lista CC0 de audio y candidatas OFL en `game/04`.
  - `config/i18n/strings.csv`: corregida expresión en `vo.ch2.vending_solved` (`«Subir por la escalera hacia las campanas»`) y entrecomilladas 5 filas con comas (`vo.ch3.mirror_anomaly`, `vo.ch4.night_warning`, `journal.p1.body`, `journal.p3.body`, `journal.p4.body`) que Godot habría truncado; `test_gameplay_rules.gd` ahora exige `row.size() == 3`.

### Sesión 2026-12-28 (PC Windows) — Auditoría visual en vivo (Cap. 1–5 + F3 Grayscale) y fixes mínimos F1–F2
- **Métricas en vivo reales (RTX 4060, 1280×720 ventana / 1920×1080 viewport, Forward+ D3D12, `Nodes: 454 → 457`):**
  - **Main Menu:** ~120 FPS (fondo plano azul oscuro provisional; pendiente integrar vista costera + fuentes OFL en Fase 5).
  - **Cap. 1 (El Tren Costero · Mediodía):** `120 FPS` · `87–90` draw calls (lateral) / **`258–272`** draw calls (mirando al frente por la puerta porque Cap. 2–5 están en el frustum sin `OccluderInstance3D`).
  - **Cap. 2 (Apeadero/Cruce/Puente · Mediodía):** `120–121 FPS` · `223–238` draw calls.
  - **Cap. 3 (Escalera y Campanas · Atardecer):** `120 FPS` · `190` draw calls *(antes `47` porque el jugador caía al vacío a `y=-14297` en `z=-24.8`)*.
  - **Cap. 4 (Santuario de Cedros · Noche):** `120 FPS` · `151–153` draw calls (farolillo OFF) / `172` (ON).
  - **Cap. 5 (Vías Sumergidas · Noche/Amanecer):** `120 FPS` · `66–78` draw calls.
- **Fallos críticos detectados en vivo (no capturados por checks headless) y corregidos mínimamente:**
  - `src/world/grass_field.gd`: crash en runtime `Invalid assignment of property 'material' on ArrayMesh` → `surface_set_material(0, mat)`.
  - `src/world/chapter_builder.gd`: hueco de `1.2 m` entre `CoastalRoad` (`z=-24.0`) y `StairRamp` (`z=-25.2`) bajo el spawn de Cap. 3 (`z=-24.8`, jugador caía a `y=-14297`) → añadido `StairLanding` (`6.5×0.5×3.0 m`).
  - `assets/shaders/grass_blades.gdshader`: explosión de bloom blanco + píxeles NaN negros en el arrozal (`pow(0.0, 0.85)` en D3D12 + `BACKLIGHT` excesivo) → `clamp(v_height, 0.001, 1.0)` y `BACKLIGHT` moderado (`0.18 + 0.34 * h_safe`).
  - `assets/shaders/water_caustics.gdshader`: cuadrícula visible en el mar por `value_noise` alineado a ejes + `hash21` débil → campo de olas rotado + hash 3-vec sin artefactos + `pow()` seguro.
  - `assets/shaders/sky_stylized.gdshader`: estrellas formando líneas rectangulares convergentes por proyección planar `floor(dir.xz/(dir.y+0.25)*140)` y nubes cuadradas → hash 3D esférico `hash31(floor(dir*190.0))` con puntos suaves + rotación de octavas en `fbm` + `pow()` seguro.
  - `src/core/time_of_day.gd`: `_sky_mat` quedaba `null` por orden de `_ready()` (no actualizaba cielo/estrellas/nubes) y `fog_sky_affect`/`volumetric_fog_sky_affect` por defecto (`1.0`) tapaban el cielo entero en Dawn/Dusk/Night → enlace perezoso de `_sky_mat`, `fog_sky_affect = 0.08`, `volumetric_fog_sky_affect = 0.12`.
  - `config/lighting_presets/{midday,dusk,night,dawn}.tres`: menos niebla opaca (`midday: 0.0018`, `dusk: 0.0034`, `night: 0.009`, `dawn: 0.0024`), más ambiente/luna en noche (`ambient_energy: 0.24 → 0.44`, `sun_energy: 0.32 → 0.52`) para que muros de cobertura y los 3 faroles apagados se lean en *grayscale check* sin aplastarse a `#000000`.
  - `config/tuning.gd`: `lantern_energy: 1.6 → 2.1`, `lantern_range_m: 6.5 → 8.0` para mejor lectura de suelo y faroles en Cap. 4 manteniendo riesgo-recompensa.
- **Pendientes conocidos antes/durante Fase 3 (Blender 5.3.1: `tools/blender/build_modular_kit.py` + `blender` MCP):**
  - `LanternRig` (`src/player/player.tscn`): cilindro liso demasiado grande/alto en la esquina inferior derecha y emisión `2.4` muy agresiva (se sustituirá por `chochin_lantern` GLB en Fase 3; bajar emisión a ~`1.1–1.4`).
  - `Anomaly` (`src/stealth/anomaly.tscn`): hoy es una cápsula cian brillante; en `mood_08`/`env_05` debe ser silueta oscura esbelta con halo/rim cian sutil.
  - `CoastalOcean` (`chapter_builder.gd`): borde recto visible a la izquierda (`x=1`) en Cap. 5; ensanchar/desplazar hacia `-X` para envolver completamente las vías sumergidas.
  - `Draw calls` Cap. 1 frontal (`258–272`, >250): añadir `OccluderInstance3D` o toggling de visibilidad por capítulo al pasar a Fase 3/4.
  - `Main Menu`: hoy usa `ColorRect` oscuro en lugar de vista 3D/ilustración costera soleada (`mood_13`); fuentes OFL (`Shippori Mincho` + `Noto Sans`) en Fase 5.
  - `project.godot`: solapamiento menor de Flecha Izq/Der entre `move_left_alt`/`move_right_alt` y `diary_prev`/`diary_next` (ignorado cuando el diario está abierto, pero conviene limpiar).
  - **Checks headless post-fixes:** re-ejecutados al cierre de la sesión *(ver resultado en salida de verificación).*
- **Repaso de costuras, colisiones y barrera ferroviaria (Cap. 1–5):**
  - `src/world/chapter_builder.gd`:
    - **Cap. 1 (tren):** `DoorFrame` y `TrainWallRightGlass` ahora tienen colisión (`true`) + añadido mamparo frontal (`TrainFrontWallL/R/Top`) → caminar recto detiene al jugador en `z=12.58` frente al prompt `[Clic Izq. / A]` sin caer jamás al vacío.
    - **Cap. 2 (costuras y límites):** `Platform` ajustada a `z=4.25, len=12.5` (sin *z-fighting* con `CoastalRoad` en `z=-2.0`) + muros invisibles de borde (`Ch2_Guard*`).
    - **Cap. 2→3 (`StairLanding`):** reducida de `3.0` a `1.6 m` (`z=[-24.0, -25.6]`) eliminando el *z-fighting* triangular frente a `StairGateBarrier`; `StairRamp` ajustada `-0.015 m` + muros invisibles laterales y trasero.
    - **Cap. 4 (`SanctuaryFloor`):** ajustada a `z=-75.5, len=33.0` (sin *z-fighting* con `ChimeStreetFloor` en `z=-59.0`) + guardia trasera `Ch4_GuardSouth`.
    - **Cap. 5 (`PierRamp` y océano):** pendiente recalculada exacta (`4.20 → -0.15`, `z=[-92.0, -108.0]`), guardias invisibles de borde (`Ch5_Guard*`) y `CoastalOcean`/`Seabed` ampliados (`320×280 m`) eliminando el corte recto en el lado izquierdo.
  - `src/world/crossing_gate.gd`: corregido signo de rotación de la barrera (`target_deg: 0.0` cerrada, `-78.0` abierta hacia arriba; antes `+74.0` se clavaba en el suelo). Inicializada a `-78.0` en `_ready()` y `BarPivot.y = 1.20`.
- **Auditoría física y de progresión (Cap. 1–5 — barrera real, rampas a ras, anti-bypass y UI):**
  - `src/world/crossing_gate.gd` + `chapter_builder.gd`: añadida barra de ancho completo (`6.8 m`) con poste izquierdo (`LeftPost`), vallas laterales fijas (`CrossingFenceW/E` 1:1 con los bordes), **`BlockerBody/BlockerShape`** (`6.8×2.3×0.32 m`, bloquea tanto de pie como agachado sin atrapar al jugador si ya cruza la línea `±0.55 m`), y **bombillas rojas emisivas propias (`RedBulbA/B`)** independientes de `practical_lights_scale` (antes invisibles al mediodía).
  - `src/world/chapter_builder.gd`:
    - `StairRamp` (Cap. 3) recalculada con trigonometría exacta entre `(z=-25.6, y=0.0)` y `(z=-37.0, y=4.2)` — eliminado el escalón invisible de `26.6 cm` en lo alto de la escalera.
    - `PierRamp` (Cap. 5) recalculada a ras entre `(z=-92.0, y=4.20)` y `(z=-108.0, y=-0.15)`.
    - Añadidos muros de flanqueo en `Gate_Ch2_To_Ch3` (`Ch2_GateFlankW/E`), `Gate_Ch3_To_Ch4` (`Ch3_GateFlankW/E` + perímetro calle `Ch3_StreetGuardW/E`, `Ch3_StreetSouthW/E`) y `Gate_Ch4_To_Ch5` (`Ch4_GateFlankW/E`) para impedir saltar los 3 puzzles rodeando las puertas.
    - Añadidos postes `EndCanopyPostA/B` bajo la marquesina flotante de Cap. 5 y reducida la intensidad del fluorescente (`2.4 → 2.0`).
  - `src/player/player_controller.gd`: `teleport_to()` ahora resetea también `camera_rig._pitch_rad` / `camera.rotation.x` y `reset_physics_interpolation()`.
  - `src/stealth/anomaly_ai.gd`: `reset_to_patrol()` llama `reset_physics_interpolation()`.
  - `src/world/main.gd`: `_on_chapter_teleport()` limpia `GameState.is_hidden = false`.
  - `src/world/train_rig.gd`: balanceo movido a `_physics_process` solo en X (`±0.008 m`) para evitar micro-jitter vertical del colisionador.
  - `src/ui/settings_menu.gd`: `_refresh_labels()` ahora retraduce también etiquetas de sliders y checkboxes al cambiar ES/EN en caliente.
  - **Verificación física (`check_crossing_physics.gd` + en vivo):** barrera cerrada bloquea en `z=-4.136`, abierta deja cruzar a `z=-9.178`, los 3 flanqueos de puzzles bloquean (`0 failed`), escalera Cap. 3 sube sin enganches a `(y=4.20, z=-38.93)` y rampa Cap. 5 baja a `(y=-0.15, z=-110.43)`.

### Sesión 2026-12-28 (PC Windows) — Fase 3 arranque: 14 GLB modulares en Blender 5.3.1 integrados en Godot 4.8
- **Generación y verificación en Blender 5.3.1:**
  - `tools/blender/build_modular_kit.py`: ampliado de 12 a **14 módulos GLB** normalizados (`1u=1m`, pivote base, `Y-up`, escala aplicada): añadidos `chochin_lantern.glb`, `anomaly_silhouette.glb` (silueta esbelta oscura `~2.35 m` con sutil halo cian) y detalladas 3 filas de latas/botones/panel en `vending_machine_shiokaze.glb`.
  - Lineup completo inspeccionado visualmente vía `blender` MCP (`look` front/3-4) antes de importar en Godot.
- **Integración en vivo (manteniendo colisiones y lógica intactas):**
  - `src/player/lantern_rig.gd` + `player.tscn`: `chochin_lantern.glb` en mano derecha (emisión `2.4 → 1.35`, posición `-0.34 m`).
  - `src/stealth/anomaly.tscn`: `anomaly_silhouette.glb` reemplazando la cápsula cian brillante.
  - `src/world/chapter_builder.gd`: integrados `torii_gate`, `stone_lantern_toro`, `japanese_mailbox_red`, `vending_machine_shiokaze`, `crossing_gate_module` (barra animada + bombillas propias intactas), `convex_mirror_corner`, `furin_chime`, `station_bench_wood`, `jizo_statue_alcove`, `coastal_tetrapod`, `utility_pole_rural` y `shrine_wall_module` en Cap. 2–5.
- **Métricas en vivo tras integrar los 14 GLB (RTX 4060, 1280×720, `Nodes: 818`):**
  - Cap. 2: `120 FPS` · **`587` draw calls** (antes `238`).
  - Cap. 3 (calle): `120 FPS` · **`349` draw calls** (antes `182`).
  - Cap. 4 (noche, farolillo ON): `120 FPS` · **`401` draw calls** (antes `172`).
  - Cap. 5: `120 FPS` · **`186` draw calls** (antes `65`).
- **Checks headless + física:** `214` scripts OK, `5` shaders OK, `0` fallos UI, `0` fallos reglas, `0` fallos `check_crossing_physics.gd` (`FINAL_EXIT=0`).
- **Próximo paso (Fase 3 continuación → Fase 4 jugabilidad):**
  1. Unir sub-mallas (`bpy.ops.object.join()`) en `build_modular_kit.py` y añadir `OccluderInstance3D`/visibilidad por capítulo para bajar **<250 draw calls** en Cap. 2–4.
  2. Añadir casas *kawara*, árboles cedro/pino con ramas *alpha*, bici *mamachari* y cortinas *noren* (`mood_06`, `mood_10`, `mood_14`).
  3. **Clave contra sensación de juego corto/vacío (Fase 4–5):** expandir cada capítulo con exploración lateral, puzzles reales de contraste **diario vs. entorno**, audio CC0 real (cigarras/olas/tren/pasos) y eventos de ritmo/tensión (tren fantasma cruzando, eco en espejo, reloj de la estación).