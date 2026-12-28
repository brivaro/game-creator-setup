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